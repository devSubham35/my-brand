"use client";

import { useMutation } from "@tanstack/react-query";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ValidatedForm } from "@/components/admin/validated-form";

type ManagedImage = { id: string; alt_text: string; is_primary: boolean };

export function ProductImageManager({ productId, images }: { productId: string; images: ManagedImage[] }) {
  const router = useRouter();
  const uploadMutation = useMutation({
    mutationFn: async (body: FormData) => {
      const response = await fetch(`/api/admin/products/${productId}/images`, { method: "POST", body });
      const payload: unknown = await response.json();
      const result = payload as { message?: unknown };
      if (!response.ok) throw new Error(typeof result.message === "string" ? result.message : "Upload failed.");
    },
  });
  const deleteMutation = useMutation({
    mutationFn: async (imageId: string) => {
      const response = await fetch(`/api/admin/product-images/${imageId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Image could not be deleted.");
    },
  });
  const pendingAction = uploadMutation.isPending ? "upload" : deleteMutation.isPending ? deleteMutation.variables : null;

  async function submit(form: HTMLFormElement) {
    try {
      await uploadMutation.mutateAsync(new FormData(form));
      toast.success("Image uploaded.");
      form.reset();
      router.refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    }
  }

  async function remove(image: ManagedImage) {
    if (image.is_primary || !window.confirm("Delete this unused gallery image?")) return;
    try {
      await deleteMutation.mutateAsync(image.id);
      toast.success("Image deleted.");
      router.refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Delete failed.");
    }
  }

  return (
    <div className="space-y-5">
      <ValidatedForm validation="productImage" onValidSubmit={submit} className="rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
        <h2 className="font-black text-primary">Private product images</h2>
        <p id="image-help" className="mt-1 text-xs text-muted-foreground">JPG, PNG or WebP up to 5 MB. Files remain in the private Neon bucket and are delivered through the application.</p>
        <div className="mt-4 space-y-2">
          <Label htmlFor="product-image">Image file</Label>
          <Input id="product-image" name="file" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="image-help" required className="h-11 rounded-xl bg-white" />
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Checkbox id="primary-image" name="primary" value="true" />
          <Label htmlFor="primary-image">Set as primary storefront image</Label>
        </div>
        <Button type="submit" size="sm" className="mt-4" disabled={pendingAction !== null} aria-busy={pendingAction === "upload"}>
          {pendingAction === "upload" ? <LoaderCircle className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
          {pendingAction === "upload" ? "Uploading…" : "Upload image"}
        </Button>
      </ValidatedForm>
      <section className="rounded-2xl bg-white p-5 shadow-sm" aria-labelledby="gallery-title">
        <h2 id="gallery-title" className="font-black text-primary">Gallery</h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {images.map((image) => (
            <div key={image.id} className="relative overflow-hidden rounded-xl border border-primary/10">
              <Image src={`/api/product-images/${image.id}`} alt={image.alt_text} width={180} height={180} className="aspect-square w-full object-cover" unoptimized />
              {image.is_primary ? (
                <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-1 text-[0.6rem] font-black uppercase text-primary">Primary</span>
              ) : (
                <Button type="button" variant="ghost" size="icon" disabled={pendingAction !== null} aria-busy={pendingAction === image.id} aria-label={`Delete ${image.alt_text}`} onClick={() => void remove(image)} className="absolute right-2 top-2 size-8 bg-white text-red-700 shadow">
                  {pendingAction === image.id ? <LoaderCircle className="size-3 animate-spin" /> : <Trash2 className="size-3" />}
                </Button>
              )}
            </div>
          ))}
          {!images.length && <p className="col-span-2 text-sm text-muted-foreground">No uploaded gallery images yet.</p>}
        </div>
      </section>
    </div>
  );
}
