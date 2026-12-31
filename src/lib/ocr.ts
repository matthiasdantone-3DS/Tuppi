import { createWorker, PSM, type Worker } from 'tesseract.js';
import type { OcrProgress } from '../types';

export const MAX_RECEIPT_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_SIDE = 2400;

let workerPromise: Promise<Worker> | null = null;
let progressListener: ((progress: OcrProgress) => void) | null = null;

const assetUrl = (path: string): string =>
  new URL(`${import.meta.env.BASE_URL}tesseract/${path}`, window.location.href).href;

export function validateReceiptFile(file: File): string | null {
  if (file.size === 0) return 'Il file è vuoto. Scegli una foto dello scontrino.';
  if (file.size > MAX_RECEIPT_BYTES) return 'La foto è troppo grande: il limite è 12 MB.';
  if (file.type && !file.type.startsWith('image/')) return 'Puoi caricare solo una foto dello scontrino.';
  return null;
}

async function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker('ita', 1, {
      workerPath: assetUrl('worker.min.js'),
      corePath: assetUrl('core'),
      langPath: assetUrl('lang'),
      gzip: true,
      logger: (message) => {
        progressListener?.({
          status: typeof message.status === 'string' ? message.status : '',
          progress: typeof message.progress === 'number' ? message.progress : 0,
        });
      },
    })
      .then(async (worker) => {
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.AUTO,
          preserve_interword_spaces: '1',
        });
        return worker;
      })
      .catch((error: unknown) => {
        workerPromise = null;
        throw error;
      });
  }
  return workerPromise;
}

/** Ridimensiona e migliora il contrasto della foto prima del riconoscimento. */
async function preprocessReceipt(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas non disponibile.');

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.filter = 'grayscale(1) contrast(1.5)';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const processed = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!processed) throw new Error('Conversione immagine non riuscita.');
    return processed;
  } finally {
    bitmap.close();
  }
}

export async function recognizeReceipt(
  file: File,
  onProgress: (progress: OcrProgress) => void,
): Promise<string> {
  progressListener = onProgress;
  try {
    onProgress({ status: 'Preparo la foto…', progress: 0.02 });
    const image = await preprocessReceipt(file);
    onProgress({ status: 'Preparo il lettore…', progress: 0.05 });
    const worker = await getWorker();
    const { data } = await worker.recognize(image);
    onProgress({ status: 'Fatto', progress: 1 });
    return data.text;
  } finally {
    progressListener = null;
  }
}
