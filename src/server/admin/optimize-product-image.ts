import sharp from "sharp";

import { imageFileError } from "@/lib/product-images";
import { detectImageContentType } from "./request-security";
import { AdminServiceError } from "./service";

export async function optimizeProductImage(file: File) {
  const error = imageFileError(file);
  if (error) throw new AdminServiceError("invalid_image", error, 400);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (detectImageContentType(bytes) !== file.type) {
    throw new AdminServiceError("invalid_image", "The file does not match its image format.", 400);
  }
  try {
    return await sharp(bytes, { limitInputPixels: 40000000 })
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    throw new AdminServiceError("invalid_image", "Choose a valid image up to 40 megapixels.", 400);
  }
}
