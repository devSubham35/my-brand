"use client";

import { useMutation } from "@tanstack/react-query";
import { ImagePlus, Images, LoaderCircle, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { QueryProvider } from "@/components/providers/query-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { maximumProductImages } from "@/lib/product-images";
import { cn } from "@/lib/utils";

type ManagedImage = { id: string; alt_text: string; is_primary: boolean };
type SelectedImage = { file: File; previewUrl: string };

export function ProductImageManager({ productId, images }: { productId: string; images: ManagedImage[] }) {
  return <QueryProvider><ProductImageManagerContent productId={productId} images={images} /></QueryProvider>;
}

function ProductImageManagerContent({ productId, images }: { productId: string; images: ManagedImage[] }) {
  const router = useRouter();
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const selectedImagesRef = useRef<SelectedImage[]>([]);
  const [fileError, setFileError] = useState<string>();
  const [isDragging, setIsDragging] = useState(false);
  const remainingSlots = Math.max(0, maximumProductImages - images.length);
  const availableSlots = Math.max(0, remainingSlots - selectedImages.length);

  useEffect(() => () => {
    selectedImagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl));
  }, []);
  const uploadMutation = useMutation({
    mutationFn: async ({ files, primary }: { files: File[]; primary: boolean }) => {
      for (const [index, file] of files.entries()) {
        const body = new FormData();
        body.set("file", file);
        if (primary && index === 0) body.set("primary", "true");
        const response = await fetch(`/api/admin/products/${productId}/images`, { method: "POST", body });
        const payload: unknown = await response.json();
        const result = payload as { message?: unknown };
        if (!response.ok) throw new Error(typeof result.message === "string" ? result.message : "Upload failed.");
      }
    },
  });
  const deleteMutation = useMutation({
    mutationFn: async (imageId: string) => {
      const response = await fetch(`/api/admin/product-images/${imageId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Image could not be deleted.");
    },
  });
  const pendingAction = uploadMutation.isPending ? "upload" : deleteMutation.isPending ? deleteMutation.variables : null;
  const imageSelectionDisabled = remainingSlots === 0 || pendingAction !== null;

  function replaceSelectedImages(files: File[]) {
    selectedImagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl));
    const next = files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    selectedImagesRef.current = next;
    setSelectedImages(next);
  }

  function clearSelectedImages() {
    replaceSelectedImages([]);
  }

  function removeSelectedImage(previewUrl: string) {
    if (pendingAction !== null) return;
    setSelectedImages((current) => {
      const removed = current.find((image) => image.previewUrl === previewUrl);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      const next = current.filter((image) => image.previewUrl !== previewUrl);
      selectedImagesRef.current = next;
      return next;
    });
  }

  function selectFiles(files: File[]) {
    setFileError(undefined);
    if (files.length === 0) return;
    if (remainingSlots === 0) {
      clearSelectedImages();
      setFileError(`A product can have a maximum of ${maximumProductImages} images.`);
      return;
    }
    if (files.length > remainingSlots) {
      clearSelectedImages();
      setFileError(`You can add ${remainingSlots} more ${remainingSlots === 1 ? "image" : "images"}.`);
      return;
    }
    if (files.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
      clearSelectedImages();
      setFileError("Choose JPEG, PNG or WebP images.");
      return;
    }
    if (files.some((file) => file.size <= 0 || file.size > 5 * 1024 * 1024)) {
      clearSelectedImages();
      setFileError("Each image must be 5 MB or smaller.");
      return;
    }
    replaceSelectedImages(files);
  }

  function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    selectFiles(Array.from(event.currentTarget.files ?? []));
    event.currentTarget.value = "";
  }

  function dropFiles(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (imageSelectionDisabled) return;
    selectFiles(Array.from(event.dataTransfer.files));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedImages.length === 0) return;
    const form = event.currentTarget;
    const files = selectedImages.map((image) => image.file);
    try {
      const primary = new FormData(form).get("primary") === "true";
      await uploadMutation.mutateAsync({ files, primary });
      toast.success(`${files.length} ${files.length === 1 ? "image" : "images"} uploaded.`);
      form.reset();
      clearSelectedImages();
      setFileError(undefined);
      router.refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
      form.reset();
      clearSelectedImages();
      router.refresh();
    }
  }

  async function remove(image: ManagedImage) {
    if (image.is_primary) return;
    try {
      await deleteMutation.mutateAsync(image.id);
      toast.success("Image deleted.");
      router.refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Delete failed.");
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-primary/10 bg-white shadow-sm" aria-labelledby="product-images-title">
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/7 text-primary"><Images className="size-5" /></span>
          <div>
            <h2 id="product-images-title" className="font-black text-primary">Product images</h2>
            <p id="image-help" className="mt-0.5 text-xs leading-5 text-muted-foreground">JPEG, PNG or WebP. Up to 5 MB each.</p>
          </div>
        </div>

        <form noValidate onSubmit={(event) => void submit(event)} className="mt-4 space-y-4">
          <div>
            <input id="product-image" name="files" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={chooseFiles} disabled={imageSelectionDisabled} aria-describedby={fileError ? "product-image-error" : "image-help"} aria-invalid={Boolean(fileError)} className="sr-only" />
            <Label
              htmlFor="product-image"
              onDragEnter={(event) => { event.preventDefault(); if (!imageSelectionDisabled) setIsDragging(true); }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={() => setIsDragging(false)}
              onDrop={dropFiles}
              className={cn(
                "flex min-h-24 flex-col items-center justify-center rounded-lg border border-dashed px-4 py-4 text-center transition-colors",
                imageSelectionDisabled
                  ? "cursor-not-allowed border-primary/10 bg-primary/[0.02] opacity-60"
                  : isDragging
                    ? "cursor-copy border-accent bg-accent/10"
                    : "cursor-pointer border-primary/20 bg-primary/[0.025] hover:border-primary/40 hover:bg-primary/[0.045]",
              )}
            >
              <ImagePlus className="mb-2 size-5 text-primary/55" />
              <span className="max-w-full truncate text-sm font-bold text-primary">
                {remainingSlots === 0 ? `${maximumProductImages} image limit reached` : isDragging ? "Drop images here" : selectedImages.length ? `${selectedImages.length} ${selectedImages.length === 1 ? "image" : "images"} selected` : "Drag images here or browse"}
              </span>
              <span className="mt-1 text-xs font-normal text-muted-foreground">{remainingSlots > 0 && `${availableSlots} ${availableSlots === 1 ? "slot" : "slots"} available`}</span>
            </Label>
            {fileError && <p id="product-image-error" role="alert" className="mt-2 text-xs font-bold text-red-700">{fileError}</p>}
            {selectedImages.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Selected image previews">
                {selectedImages.map((image) => (
                  <div key={image.previewUrl} className="group relative overflow-hidden rounded-lg border border-primary/10 bg-primary/[0.025]">
                    <Image src={image.previewUrl} alt={`Preview of ${image.file.name}`} width={120} height={96} unoptimized className="h-20 w-full object-cover" />
                    <button type="button" disabled={pendingAction !== null} onClick={() => removeSelectedImage(image.previewUrl)} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-md bg-white/95 text-red-700 shadow-sm transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:cursor-not-allowed disabled:opacity-45" aria-label={`Remove ${image.file.name}`}>
                      <X className="size-3.5" />
                    </button>
                    <p className="truncate px-2 py-1.5 text-[0.65rem] font-medium text-primary/70" title={image.file.name}>{image.file.name}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Checkbox id="primary-image" name="primary" value="true" disabled={imageSelectionDisabled} />
            <Label htmlFor="primary-image" className="text-sm">Set first image as primary</Label>
          </div>

          <Button type="submit" size="sm" className="w-full" disabled={selectedImages.length === 0 || pendingAction !== null} aria-busy={pendingAction === "upload"}>
            {pendingAction === "upload" ? <LoaderCircle className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
            {pendingAction === "upload" ? "Uploading…" : `Upload${selectedImages.length ? ` ${selectedImages.length}` : ""} ${selectedImages.length === 1 ? "image" : "images"}`}
          </Button>
        </form>
      </div>

      <div className="border-t border-primary/10 p-5" aria-labelledby="gallery-title">
        <div className="flex items-center justify-between gap-3">
          <h3 id="gallery-title" className="font-black text-primary">Gallery</h3>
          <span className="text-xs font-bold text-muted-foreground">{images.length}/{maximumProductImages} images</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {images.map((image) => (
            <div key={image.id} className="relative overflow-hidden rounded-lg border border-primary/10">
              <Image src={`/api/admin/product-images/${image.id}?variant=gallery`} alt={image.alt_text} width={180} height={180} className="aspect-square w-full object-contain" unoptimized />
              {image.is_primary ? (
                <span className="absolute left-2 top-2 rounded-md bg-accent px-2 py-1 text-[0.6rem] font-black uppercase text-primary">Primary</span>
              ) : (
                <ConfirmationDialog
                  title="Delete image?"
                  description="This image will be permanently removed from the product gallery."
                  confirmLabel="Delete image"
                  pendingLabel="Deleting…"
                  destructive
                  onConfirm={() => remove(image)}
                  trigger={
                    <Button type="button" variant="ghost" size="icon" disabled={pendingAction !== null} aria-busy={pendingAction === image.id} aria-label={`Delete ${image.alt_text}`} className="absolute right-2 top-2 size-8 bg-white text-red-700 shadow">
                      {pendingAction === image.id ? <LoaderCircle className="size-3 animate-spin" /> : <Trash2 className="size-3" />}
                    </Button>
                  }
                />
              )}
            </div>
          ))}
          {!images.length && <div className="col-span-2 rounded-lg bg-primary/[0.025] px-4 py-6 text-center"><Images className="mx-auto size-5 text-primary/25" /><p className="mt-2 text-sm text-muted-foreground">No gallery images yet.</p></div>}
        </div>
      </div>
    </section>
  );
}
