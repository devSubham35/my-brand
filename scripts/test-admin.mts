import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";

import { config } from "dotenv";
import pg from "pg";

import { withVerifiedPostgresSsl } from "../src/lib/postgres-url";

config({ path: ".env.local" });
const rawDatabaseUrl = process.env.DATABASE_URL;
const databaseUrl = rawDatabaseUrl ? withVerifiedPostgresSsl(rawDatabaseUrl) : undefined;
const rateSecret = process.env.NEON_AUTH_COOKIE_SECRET;
if (!databaseUrl || !rateSecret) throw new Error("DATABASE_URL and NEON_AUTH_COOKIE_SECRET are required");

const {
  AdminServiceError,
  adjustInventory,
  setProductActive,
  getAdminProduct,
  getStoreSettings,
  inventoryAdjustmentSchema,
  listAuditLogs,
  listInventoryMovements,
  listPayments,
  productInputSchema,
  saveProduct,
  settingsInputSchema,
  updateOrderStatus,
  updateStoreSettings,
} = await import("../src/server/admin/service.ts");
const { getAdminIdentityForSession, adminEmailOtpEnabled } = await import("../src/server/admin/auth.ts");
const { detectImageContentType, isSameOriginRequest } = await import("../src/server/admin/request-security.ts");
const { initiateRefund, refundInputSchema } = await import("../src/server/admin/refund-service.ts");
type RazorpayRefund = import("../src/server/payments/razorpay-client.ts").RazorpayRefund;

const pool = new pg.Pool({ connectionString: databaseUrl, max: 2 });
const marker = `ADMINTEST-${Date.now()}`;
const sessionId = randomUUID();
const adminId = randomUUID();
const admin = { id: adminId, email: `${marker.toLowerCase()}@example.com` };
const orderIds: string[] = [];
const productIds: string[] = [];
let originalSettings: Record<string, unknown> | undefined;

async function createPaidOrder(productId: string, unitPrice = 12345) {
  const orderId = randomUUID(); const paymentId = randomUUID(); orderIds.push(orderId);
  await pool.query(
    `INSERT INTO orders
      (id,reference,idempotency_key_hash,confirmation_token_hash,customer_name,customer_email,
       customer_phone,shipping_address,status,reservation_expires_at,subtotal_paise,shipping_paise,total_paise,created_at,updated_at)
     VALUES ($1,$2,$3,$4,'Admin Test Customer','test@example.com','9876543210',$5::jsonb,
       'confirmed',now()+interval '10 minutes',$6,0,$6,now(),now())`,
    [orderId,`${marker}-${orderId.slice(0,8)}`,randomUUID(),randomUUID(),JSON.stringify({line1:"Test",city:"Pune",state:"Maharashtra",postalCode:"411001",country:"India"}),unitPrice],
  );
  await pool.query(
    `INSERT INTO order_items (order_id,product_id,product_name,quantity,unit_price_paise,line_total_paise,created_at,updated_at)
     VALUES ($1,$2,'Historical Product',1,$3,$3,now(),now())`, [orderId,productId,unitPrice],
  );
  await pool.query(
    `INSERT INTO payments (id,order_id,razorpay_order_id,razorpay_payment_id,status,provider_status,currency,amount_paise,paid_at,created_at,updated_at)
     VALUES ($1,$2,$3,$4,'paid','captured','INR',$5,now(),now(),now())`,
    [paymentId,orderId,`order_${randomUUID().replaceAll("-","")}`,`pay_${randomUUID().replaceAll("-","")}`,unitPrice],
  );
  return { orderId, paymentId, unitPrice };
}

async function cleanup() {
  if (orderIds.length) {
    await pool.query("DELETE FROM refunds WHERE payment_id IN (SELECT id FROM payments WHERE order_id=ANY($1::uuid[]))",[orderIds]);
    await pool.query("DELETE FROM order_status_history WHERE order_id=ANY($1::uuid[])",[orderIds]);
    await pool.query("DELETE FROM inventory_reservations WHERE order_id=ANY($1::uuid[])",[orderIds]);
    await pool.query("DELETE FROM order_items WHERE order_id=ANY($1::uuid[])",[orderIds]);
    await pool.query("DELETE FROM payments WHERE order_id=ANY($1::uuid[])",[orderIds]);
    await pool.query("DELETE FROM orders WHERE id=ANY($1::uuid[])",[orderIds]);
  }
  await pool.query("DELETE FROM admin_audit_logs WHERE admin_id=$1",[adminId]);
  await pool.query("DELETE FROM inventory_movements WHERE admin_id=$1",[adminId]);
  if(productIds.length) await pool.query("DELETE FROM products WHERE id=ANY($1::uuid[])",[productIds]);
  await pool.query("DELETE FROM admins WHERE id=$1",[adminId]);
  if (originalSettings) {
    await pool.query(
      `UPDATE store_settings SET store_name=$1,contact_information=$2,support_email=$3,
       support_phone=$4,support_hours=$5,support_instructions=$6,default_shipping_paise=$7,
       free_shipping_threshold_paise=$8,low_stock_threshold=$9,announcement=$10,updated_at=$11 WHERE id='default'`,
      [originalSettings.store_name,originalSettings.contact_information,originalSettings.support_email,
       originalSettings.support_phone,originalSettings.support_hours,originalSettings.support_instructions,originalSettings.default_shipping_paise,
       originalSettings.free_shipping_threshold_paise,originalSettings.low_stock_threshold,
       originalSettings.announcement,originalSettings.updated_at],
    );
  } else {
    await pool.query("DELETE FROM store_settings WHERE id='default'");
  }
  const keys=["product","inventory","order-status","refund","settings"].map((action)=>
    createHmac("sha256",rateSecret).update(`admin-mutation:${adminId}:${action}`).digest("hex"));
  await pool.query("DELETE FROM checkout_rate_limits WHERE key_hash=ANY($1::text[])",[keys]);
}

async function run() {
  const settingsSnapshot=await pool.query<Record<string,unknown>>("SELECT * FROM store_settings WHERE id='default'");
  originalSettings=settingsSnapshot.rows[0];
  await cleanup();
  await pool.query(
    "INSERT INTO admins (id,email,password_hash,active,created_at,updated_at) VALUES ($1,$2,'test-only',true,now(),now())",
    [adminId,admin.email],
  );
  const results:string[]=[];
  assert.equal(isSameOriginRequest(new Request("https://shop.example/api/admin", { headers: { origin: "https://shop.example" } })),true);
  assert.equal(isSameOriginRequest(new Request("https://shop.example/api/admin", { headers: { origin: "https://evil.example" } })),false);
  assert.equal(detectImageContentType(new Uint8Array([0xff,0xd8,0xff,0xe0])),"image/jpeg");
  assert.equal(detectImageContentType(new Uint8Array([0x3c,0x73,0x76,0x67,0x3e])),null);
  results.push("same-origin admin mutation and image signature validation: PASS");
  await pool.query(
    "INSERT INTO admin_sessions(session_id,admin_id,email_otp,expires_at) VALUES ($1,$2,$3,now()+interval '1 minute')",
    [sessionId,adminId,await adminEmailOtpEnabled()],
  );
  assert.equal(await getAdminIdentityForSession(randomUUID()),null);
  assert.deepEqual(await getAdminIdentityForSession(sessionId),{ ...admin, name: null });
  await pool.query("UPDATE admins SET active=false WHERE id=$1",[adminId]);
  assert.equal(await getAdminIdentityForSession(sessionId),null);
  await pool.query("UPDATE admins SET active=true WHERE id=$1",[adminId]);
  results.push("admin-only session and revocation: PASS");

  assert.equal(productInputSchema.safeParse({name:"x",slug:"bad slug",description:"short",pricePaise:-1,packSizeGrams:0,ingredients:"",stockQuantity:-1,featured:false,active:true}).success,false);
  results.push("invalid product price and stock validation: PASS");
  const input=productInputSchema.parse({name:`${marker} Product`,slug:marker.toLowerCase(),sku:marker,description:"A sufficiently detailed test product description.",pricePaise:12345,compareAtPricePaise:15000,packSizeGrams:70,ingredients:"Makhana, Salt",stockQuantity:5,featured:false,active:true});
  const productId=await saveProduct(admin,input); productIds.push(productId);
  assert.equal((await getAdminProduct(productId))?.name,input.name);
  results.push("product creation: PASS");
  await assert.rejects(saveProduct(admin,{...input,sku:`${marker}-2`}), (error:unknown)=>error instanceof AdminServiceError&&error.code==="duplicate_product");
  results.push("duplicate product slug: PASS");
  await saveProduct(admin,{...input,description:"Updated product description with preserved inventory.",pricePaise:13000},productId);
  assert.equal((await getAdminProduct(productId))?.price_paise,13000);
  results.push("product editing: PASS");

  await adjustInventory(admin,inventoryAdjustmentSchema.parse({productId,quantityChange:3,reason:"Test restock"}));
  await Promise.all([
    adjustInventory(admin,{productId,quantityChange:1,reason:"Concurrent A"}),
    adjustInventory(admin,{productId,quantityChange:1,reason:"Concurrent B"}),
  ]);
  assert.equal((await getAdminProduct(productId))?.stock_quantity,10);
  await assert.rejects(adjustInventory(admin,{productId,quantityChange:-11,reason:"Invalid removal"}), (error:unknown)=>error instanceof AdminServiceError&&error.code==="negative_inventory");
  results.push("atomic inventory adjustment, concurrency and negative prevention: PASS");

  const reservedOrderId=randomUUID(); orderIds.push(reservedOrderId);
  await pool.query(`INSERT INTO orders (id,reference,idempotency_key_hash,confirmation_token_hash,customer_name,customer_email,customer_phone,shipping_address,status,reservation_expires_at,subtotal_paise,shipping_paise,total_paise,created_at,updated_at) VALUES ($1,$2,$3,$4,'Reserve','reserve@example.com','9876543210',$5::jsonb,'pending_payment',now()+interval '10 minutes',1,0,1,now(),now())`,[reservedOrderId,`${marker}-reserved`,randomUUID(),randomUUID(),JSON.stringify({line1:"x",city:"x",state:"x",postalCode:"400001",country:"India"})]);
  await pool.query("INSERT INTO inventory_reservations (order_id,product_id,quantity,expires_at,created_at,updated_at) VALUES ($1,$2,10,now()+interval '10 minutes',now(),now())",[reservedOrderId,productId]);
  await assert.rejects(adjustInventory(admin,{productId,quantityChange:-1,reason:"Would violate reservation"}), (error:unknown)=>error instanceof AdminServiceError&&error.code==="reserved_inventory");
  assert.ok((await listInventoryMovements()).some((movement)=>movement.product_name===input.name));
  results.push("reservation protection and movement history: PASS");

  const paid=await createPaidOrder(productId);
  await updateOrderStatus(admin,paid.orderId,"confirmed","processing","Packing started");
  await assert.rejects(updateOrderStatus(admin,paid.orderId,"processing","confirmed"), (error:unknown)=>error instanceof AdminServiceError&&error.code==="invalid_transition");
  const historical=await pool.query<{unit_price_paise:number}>("SELECT unit_price_paise FROM order_items WHERE order_id=$1",[paid.orderId]);
  assert.equal(historical.rows[0]?.unit_price_paise,paid.unitPrice);
  results.push("valid order transition and historical price preservation: PASS");
  assert.ok((await listPayments(marker,"paid")).some((payment)=>payment.id===paid.paymentId));
  results.push("payment visibility without manual paid mutation: PASS");

  let providerCalls=0;
  const refundRequest=refundInputSchema.parse({paymentId:paid.paymentId,amountPaise:5000,reason:"Customer requested partial refund",confirmation:"REFUND",idempotencyKey:randomUUID()});
  const fakeRefund=async(paymentId:string,amount:number):Promise<RazorpayRefund>=>{providerCalls++;return{id:`rfnd_${randomUUID().replaceAll("-","")}`,payment_id:paymentId,amount,currency:"INR",status:"pending"}};
  const refundId=await initiateRefund(admin,refundRequest,fakeRefund);
  assert.equal(await initiateRefund(admin,refundRequest,fakeRefund),refundId);
  assert.equal(providerCalls,1);
  await assert.rejects(initiateRefund(admin,{...refundRequest,idempotencyKey:randomUUID(),amountPaise:paid.unitPrice},fakeRefund),(error:unknown)=>error instanceof AdminServiceError&&error.code==="refund_exceeds_balance");
  results.push("valid, duplicate and excessive refund handling: PASS");

  const uncertain = { ...refundRequest, idempotencyKey: randomUUID(), amountPaise: paid.unitPrice - refundRequest.amountPaise };
  await assert.rejects(initiateRefund(admin, uncertain, async () => { throw new Error("Provider timeout"); }),
    (error: unknown) => error instanceof AdminServiceError && error.code === "refund_provider_failed");
  const reserved = await pool.query("SELECT status,provider_status FROM refunds WHERE payment_id=$1 AND amount_paise=$2", [paid.paymentId, uncertain.amountPaise]);
  assert.deepEqual(reserved.rows[0], { status: "pending", provider_status: "awaiting_reconciliation" });
  await assert.rejects(initiateRefund(admin, { ...uncertain, idempotencyKey: randomUUID(), amountPaise: 1 }, fakeRefund),
    (error: unknown) => error instanceof AdminServiceError && error.code === "refund_exceeds_balance");
  results.push("ambiguous refund keeps its balance reserved: PASS");

  const settings=settingsInputSchema.parse({storeName:"BROS MAKHANA Test",contactInformation:"Test contact",supportEmail:"support@example.com",supportPhone:"9876543210",supportHours:"Monday to Friday, 10 am–6 pm IST",supportInstructions:"Include your order reference.",defaultShippingPaise:5900,freeShippingThresholdPaise:59900,lowStockThreshold:8,announcement:"Test announcement"});
  const orderBefore=await pool.query<{shipping_paise:number}>("SELECT shipping_paise FROM orders WHERE id=$1",[paid.orderId]);
  await updateStoreSettings(admin,settings);
  const savedSettings=await getStoreSettings();
  assert.equal(savedSettings?.default_shipping_paise,5900);
  assert.equal(savedSettings?.support_hours,settings.supportHours);
  assert.equal(savedSettings?.support_instructions,settings.supportInstructions);
  const orderAfter=await pool.query<{shipping_paise:number}>("SELECT shipping_paise FROM orders WHERE id=$1",[paid.orderId]);
  assert.equal(orderAfter.rows[0]?.shipping_paise,orderBefore.rows[0]?.shipping_paise);
  results.push("settings validation, persistence and immutable existing order: PASS");

  await setProductActive(admin,productId,false);
  assert.equal((await getAdminProduct(productId))?.active,false);
  assert.ok((await listAuditLogs({ category: "product", action: "product.deactivated", search: admin.email, limit: 1, offset: 0 })).some((entry)=>entry.admin_email===admin.email));
  results.push("product archival and immutable audit record: PASS");
  console.log(results.join("\n"));
}

try { await run(); } finally { await cleanup(); await pool.end(); }
