import pico from './vendor/pico.js';
import modelUrl from './vendor/facefinder.bin?url&inline';
import type { PreviewFace } from './framing';

const encodedModel = modelUrl.slice(modelUrl.indexOf(',') + 1);
const model = Int8Array.from(atob(encodedModel), (byte) => byte.charCodeAt(0));
const classify = pico.unpack_cascade(model);
const canvas = new OffscreenCanvas(1, 1);
const context = canvas.getContext('2d', { willReadFrequently: true });

self.onmessage = (event: MessageEvent<ImageBitmap>) => {
  const frame = event.data;
  const { width, height } = frame;
  let face: PreviewFace | undefined;
  try {
    if (!context) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.drawImage(frame, 0, 0);
    const rgba = context.getImageData(0, 0, width, height).data;
    const pixels = new Uint8Array(width * height);
    for (let i = 0; i < pixels.length; i++) {
      const j = i * 4;
      pixels[i] = (2 * rgba[j] + 7 * rgba[j + 1] + rgba[j + 2]) / 10;
    }
    const candidates = pico.run_cascade({ pixels, nrows: height, ncols: width, ldim: width }, classify, {
      shiftfactor: 0.1,
      minsize: 22,
      maxsize: Math.min(width, height),
      scalefactor: 1.15,
    });
    const detections = pico.cluster_detections(candidates, 0.2).filter((candidate) => candidate[3] > 5);
    if (detections.length === 1) {
      const [row, column, size] = detections[0];
      face = { x: column / width, y: row / height, height: size / height };
    }
  } finally {
    frame.close();
    self.postMessage(face);
  }
};
