/**
 * Client-side image resizer converting uploaded files to WebP (max 1600px)
 * before uploading to R2 so public pages stay fast and lightweight.
 */
export async function resizeImageToWebP(
  file: File,
  maxDimension = 1600,
  quality = 0.86
): Promise<{ blob: Blob; width: number; height: number; fileName: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode WebP image'));
      },
      'image/webp',
      quality
    );
  });

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
  return {
    blob,
    width,
    height,
    fileName: `${baseName}.webp`,
  };
}
