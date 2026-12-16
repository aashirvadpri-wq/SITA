export async function compressImageFile(
  file: File,
  options: {
    maxWidth?: number;
    maxHeight?: number;
    maxChars?: number;
    mimeType?: 'image/jpeg' | 'image/webp' | 'image/png';
  } = {}
): Promise<string> {
  const {
    maxWidth = 360,
    maxHeight = 360,
    maxChars = 135000,
    mimeType = 'image/webp',
  } = options;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image format.'));
    image.src = dataUrl;
  });

  let targetW = img.width;
  let targetH = img.height;

  const ratio = Math.min(maxWidth / targetW, maxHeight / targetH, 1);
  targetW = Math.max(1, Math.round(targetW * ratio));
  targetH = Math.max(1, Math.round(targetH * ratio));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  let quality = 0.86;
  let scale = 1;
  let output = '';

  for (let attempt = 0; attempt < 6; attempt++) {
    canvas.width = Math.max(1, Math.round(targetW * scale));
    canvas.height = Math.max(1, Math.round(targetH * scale));
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    output = canvas.toDataURL(mimeType, quality);

    if (output.length <= maxChars) {
      return output;
    }
    quality = Math.max(0.45, quality - 0.12);
    scale = scale * 0.85;
  }

  if (output.length > maxChars) {
    output = canvas.toDataURL('image/jpeg', 0.5);
  }
  return output.slice(0, maxChars);
}
