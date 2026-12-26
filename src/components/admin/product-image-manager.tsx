"use client";

import { GripVertical, ImagePlus, LoaderCircle, Star, X } from "lucide-react";
import { ProductImage } from "@/components/products/product-image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { Button } from "@/components/ui/button";
import { imageFileError, maximumProductImages, productImageTypes } from "@/lib/product-images";
import { cn } from "@/lib/utils";

type ManagedImage = { id: string; alt_text: string; is_primary: boolean };
type Item = { id: string; src: string; alt: string; file?: File };

export function useProductImages(images: ManagedImage[] = []) {
  const [original] = useState(images);
  const originalPrimary = original.find(image => image.is_primary)?.id;
  const [primary, setPrimary] = useState(originalPrimary ?? original[0]?.id);
  const [items, setItems] = useState<Item[]>(() => original.map(image => ({
    id: image.id, src: `/api/admin/product-images/${image.id}?variant=gallery`, alt: image.alt_text,
  })));
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, []);

  function add(files: File[]) {
    if (!files.length) return;
    if (items.length + files.length > maximumProductImages) {
      toast.error(`Choose up to ${maximumProductImages} images per product.`);
      return;
    }
    for (const file of files) {
      const error = imageFileError(file);
      if (error) { toast.error(error); return; }
    }
    const added = files.map(file => {
      const src = URL.createObjectURL(file);
      previews.current.add(src);
      return { id: crypto.randomUUID(), file, src, alt: file.name };
    });
    if (!items.length) setPrimary(added[0].id);
    setItems([...items, ...added]);
  }

  function remove(item: Item) {
    const next = items.filter(image => image !== item);
    if (item.file) {
      URL.revokeObjectURL(item.src);
      previews.current.delete(item.src);
    }
    if (item.id === primary) setPrimary(next[0]?.id);
    setItems(next);
  }

  function move(from: number, to: number) {
    if (from === to || !items[to]) return;
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    setItems(next);
  }

  function appendTo(body: FormData) {
    original.forEach(image => body.append("original", image.id));
    body.set("originalPrimary", originalPrimary ?? "");
    items.forEach(item => body.append("images", item.file ?? item.id));
    body.set("primaryIndex", String(items.findIndex(item => item.id === primary)));
  }

  const dirty = items.length !== original.length || primary !== originalPrimary ||
    items.some((item, index) => item.id !== original[index]?.id);
  return { items, primary, setPrimary, add, remove, move, appendTo, dirty, originalPrimary };
}

export function ImagePicker({ gallery, disabled }: { gallery: ReturnType<typeof useProductImages>; disabled: boolean }) {
  const { items, primary, add, move, remove, setPrimary } = gallery;
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState<{ from: number; to: number }>();
  const [over, setOver] = useState(false);
  const full = items.length >= maximumProductImages;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-black text-primary">Product images</h2>
        <span className="text-xs font-medium text-muted-foreground">{items.length} / {maximumProductImages}</span>
      </div>
      <input hidden ref={input} aria-label="Choose product images" type="file" multiple
        accept={productImageTypes.join(",")} disabled={disabled || full}
        onChange={event => { add(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
      {!full && (
        <button type="button" disabled={disabled} onClick={() => input.current?.click()}
          onDragOver={event => { event.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={event => {
            event.preventDefault();
            setOver(false);
            if (!disabled) add(Array.from(event.dataTransfer.files));
          }}
          className={cn("flex w-full flex-col items-center gap-1.5 rounded-lg border border-dashed px-2 py-4 text-sm font-semibold transition-colors hover:border-orange-400 hover:bg-orange-50",
            over ? "border-orange-500 bg-orange-50" : "border-primary/25 bg-primary/[0.02]")}>
          <ImagePlus className="size-5 text-muted-foreground" />
          Drop images here or browse
          <span className="text-xs font-normal text-muted-foreground">JPEG, PNG or WebP up to 5 MB each</span>
        </button>
      )}
      {items.length > 0 && (
        <>
          <p className="text-xs leading-5 text-muted-foreground">Drag to reorder. Star the image to display first.</p>
          <ol className="space-y-2">
            {items.map((item, index) => {
              const selected = primary === item.id;
              const removeButton = (
                <button type="button" disabled={disabled || (!!gallery.originalPrimary && items.length === 1)}
                  onClick={item.file ? () => remove(item) : undefined}
                  aria-label={`Remove image ${index + 1}`}
                  className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-700 disabled:opacity-30">
                  <X className="size-4" />
                </button>
              );
              return (
                <li key={item.id} data-image-index={index}
                  className={cn("flex items-center gap-1 rounded-lg border p-1.5",
                    drag?.to === index ? "border-orange-500 bg-orange-50" : "border-primary/10",
                    drag?.from === index && "opacity-60")}>
                  <button type="button" disabled={disabled || items.length < 2}
                    aria-label={`Move image ${index + 1}. Use up or down arrow keys.`}
                    className="flex touch-none select-none items-center gap-2 rounded-md text-muted-foreground enabled:cursor-grab active:cursor-grabbing"
                    onKeyDown={event => {
                      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                      event.preventDefault();
                      move(index, index + (event.key === "ArrowUp" ? -1 : 1));
                    }}
                    onPointerDown={event => {
                      if (!event.isPrimary || event.button !== 0) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      setDrag({ from: index, to: index });
                    }}
                    onPointerMove={event => {
                      if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                      const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-image-index]");
                      if (row) {
                        const to = Number(row.dataset.imageIndex);
                        if (to !== drag.to) setDrag({ from: index, to });
                        row.scrollIntoView({ block: "nearest" });
                      }
                    }}
                    onPointerUp={event => {
                      if (drag && event.currentTarget.hasPointerCapture(event.pointerId)) move(drag.from, drag.to);
                      setDrag(undefined);
                    }}
                    onPointerCancel={() => setDrag(undefined)}
                    onLostPointerCapture={() => setDrag(undefined)}>
                    <GripVertical className="size-4" />
                    <ProductImage src={item.src} alt={item.alt} unoptimized draggable={false} width={52} height={52}
                      className="size-13 rounded-md bg-primary/5 object-contain" />
                  </button>
                  <button type="button" disabled={disabled} aria-pressed={selected} aria-label={`Display image ${index + 1}`}
                    onClick={() => setPrimary(item.id)}
                    className={cn("ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold",
                      selected ? "bg-orange-100 text-orange-900" : "text-muted-foreground hover:bg-orange-50")}>
                    <Star className={cn("size-3.5", selected && "fill-orange-500 text-orange-600")} />
                    {selected ? "Display" : "Set display"}
                  </button>
                  {item.file ? removeButton : (
                    <ConfirmationDialog trigger={removeButton} title="Remove this image?"
                      description="The image will be deleted when you save the gallery."
                      confirmLabel="Remove" destructive onConfirm={() => remove(item)} />
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

type ManagerProps = { productId: string; images: ManagedImage[] };

export function ProductImageManager(props: ManagerProps) {
  const version = props.images.map(image => image.id + image.is_primary).join(",");
  return <EditGallery key={props.productId + version} {...props} />;
}

function EditGallery({ productId, images }: ManagerProps) {
  const gallery = useProductImages(images);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  function save() {
    const body = new FormData();
    gallery.appendTo(body);
    startTransition(async () => {
      try {
        const response = await fetch(`/api/admin/products/${productId}/images`, { method: "PUT", body });
        if (!response.ok) {
          toast.error((await response.json()).message ?? "Could not save images.");
          return;
        }
        toast.success("Product images saved.");
        startTransition(() => router.refresh());
      } catch {
        toast.error("Could not save images. Please try again.");
      }
    });
  }
  return (
    <section className="space-y-4 rounded-xl border border-primary/10 bg-white p-5 shadow-sm">
      <ImagePicker gallery={gallery} disabled={pending} />
      <Button type="button" className="w-full" disabled={pending || !gallery.dirty} onClick={save}>
        {pending && <LoaderCircle className="size-4 animate-spin" />}
        {pending ? "Saving images..." : "Save images"}
      </Button>
    </section>
  );
}
