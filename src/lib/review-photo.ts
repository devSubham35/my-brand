// Three photos must fit in a single server action request, including form overhead.
export const reviewPhotoMaxBytes = 300_000;
export const reviewPhotoPresets = [
  { edge: 960, quality: 78 },
  { edge: 960, quality: 65 },
  { edge: 768, quality: 60 },
  { edge: 480, quality: 55 },
] as const;
