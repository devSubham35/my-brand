export const maximumProductImages = 6;
export const maximumImageBytes = 5 * 1024 * 1024;
export const productImageTypes = ["image/jpeg", "image/png", "image/webp"];

export function imageFileError(file: File) {
  if (!productImageTypes.includes(file.type)) return "Choose JPEG, PNG or WebP images.";
  if (!file.size || file.size > maximumImageBytes) return "Each image must be 5 MB or smaller.";
}
