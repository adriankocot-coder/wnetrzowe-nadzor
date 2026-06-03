import type { ReportAttachment } from "@/types";
import { uid } from "./utils";

const MAX_DIM = 1280; // dłuższy bok zdjęcia
const JPEG_QUALITY = 0.72;

// Wczytuje plik. Obrazy skaluje przez canvas do dataURL (oszczędność miejsca
// w localStorage). Pliki nie-obrazowe zapisuje jako oryginalny dataURL.
export async function fileToAttachment(file: File): Promise<ReportAttachment> {
  if (file.type.startsWith("image/")) {
    const dataUrl = await downscaleImage(file);
    return {
      id: uid(),
      name: file.name,
      dataUrl,
      mimeType: "image/jpeg",
    };
  }
  const dataUrl = await readAsDataUrl(file);
  return { id: uid(), name: file.name, dataUrl, mimeType: file.type };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function downscaleImage(file: File): Promise<string> {
  const dataUrl = await readAsDataUrl(file);
  const img = await loadImage(dataUrl);

  let { width, height } = img;
  if (width > height && width > MAX_DIM) {
    height = Math.round((height * MAX_DIM) / width);
    width = MAX_DIM;
  } else if (height >= width && height > MAX_DIM) {
    width = Math.round((width * MAX_DIM) / height);
    height = MAX_DIM;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
