import { saveAttachmentBlob } from "@/lib/attachmentStorage";
import type { PendingAttachment } from "@/types/pending";

export const MAX_IMAGE_DIMENSION = 2048;
export const IMAGE_WEBP_QUALITY = 0.85;
export const MAX_PDF_SIZE_BYTES = 15 * 1024 * 1024;
export const MAX_ORIGINAL_IMAGE_SIZE_BYTES = 20 * 1024 * 1024;

export interface ProcessedAttachment {
  meta: PendingAttachment;
  blob: Blob;
}

function createAttachmentId(): string {
  return `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function loadImageElement(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen seleccionada."));
    };
    img.src = url;
  });
}

function exportCanvasBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function processAttachmentFile(
  file: File,
  options: { keepOriginalQuality: boolean },
): Promise<ProcessedAttachment> {
  const nowIso = new Date().toISOString();

  if (file.type === "application/pdf") {
    if (file.size > MAX_PDF_SIZE_BYTES) {
      throw new Error(
        `El PDF "${file.name}" supera el límite de ${formatFileSize(MAX_PDF_SIZE_BYTES)}.`,
      );
    }

    return {
      meta: {
        id: createAttachmentId(),
        name: file.name,
        mimeType: "application/pdf",
        kind: "pdf",
        size: file.size,
        compressed: false,
        createdAt: nowIso,
      },
      blob: file,
    };
  }

  if (!file.type.startsWith("image/")) {
    throw new Error(
      `El archivo "${file.name}" no es compatible. Usa imágenes (JPG, PNG, WebP) o PDF.`,
    );
  }

  if (options.keepOriginalQuality) {
    if (file.size > MAX_ORIGINAL_IMAGE_SIZE_BYTES) {
      throw new Error(
        `La imagen "${file.name}" supera el límite de ${formatFileSize(MAX_ORIGINAL_IMAGE_SIZE_BYTES)}.`,
      );
    }

    let width: number | undefined;
    let height: number | undefined;
    try {
      const img = await loadImageElement(file);
      width = img.naturalWidth;
      height = img.naturalHeight;
    } catch {
      // Continuar aun si no se pueden leer las dimensiones
    }

    return {
      meta: {
        id: createAttachmentId(),
        name: file.name,
        mimeType: file.type || "image/jpeg",
        kind: "image",
        size: file.size,
        width,
        height,
        compressed: false,
        createdAt: nowIso,
      },
      blob: file,
    };
  }

  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth;
  const srcHeight = img.naturalHeight;
  const maxSide = Math.max(srcWidth, srcHeight);
  const scale = maxSide > 0 ? Math.min(1, MAX_IMAGE_DIMENSION / maxSide) : 1;
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("No se pudo inicializar el procesador de imágenes.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let outputBlob = await exportCanvasBlob(
    canvas,
    "image/webp",
    IMAGE_WEBP_QUALITY,
  );
  if (!outputBlob) {
    outputBlob = await exportCanvasBlob(
      canvas,
      "image/jpeg",
      IMAGE_WEBP_QUALITY,
    );
  }

  if (!outputBlob) {
    return {
      meta: {
        id: createAttachmentId(),
        name: file.name,
        mimeType: file.type || "image/jpeg",
        kind: "image",
        size: file.size,
        width: srcWidth,
        height: srcHeight,
        compressed: false,
        createdAt: nowIso,
      },
      blob: file,
    };
  }

  const didShrinkDimensions =
    targetWidth < srcWidth || targetHeight < srcHeight;
  if (outputBlob.size >= file.size && !didShrinkDimensions) {
    return {
      meta: {
        id: createAttachmentId(),
        name: file.name,
        mimeType: file.type || "image/jpeg",
        kind: "image",
        size: file.size,
        width: srcWidth,
        height: srcHeight,
        compressed: false,
        createdAt: nowIso,
      },
      blob: file,
    };
  }

  return {
    meta: {
      id: createAttachmentId(),
      name: file.name,
      mimeType: outputBlob.type || "image/webp",
      kind: "image",
      size: outputBlob.size,
      width: targetWidth,
      height: targetHeight,
      compressed: true,
      createdAt: nowIso,
    },
    blob: outputBlob,
  };
}

export async function persistProcessedAttachments(
  items: ProcessedAttachment[],
): Promise<PendingAttachment[]> {
  if (items.length === 0) return [];
  await Promise.all(
    items.map((item) => saveAttachmentBlob(item.meta.id, item.blob)),
  );
  return items.map((item) => item.meta);
}
