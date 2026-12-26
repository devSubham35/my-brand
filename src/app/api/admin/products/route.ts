import { saveProductGalleryRequest } from "@/server/admin/product-gallery";

export async function POST(request: Request) {
  return saveProductGalleryRequest(request);
}
