export interface PreviewFace {
  /** Coordinates in the unmirrored source, normalized to the full frame. */
  x: number;
  y: number;
  height: number;
}

export interface PreviewCrop {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function previewCrop(face: PreviewFace, sourceAspect: number, viewportAspect: number): PreviewCrop {
  const fitHeight = Math.min(1, sourceAspect / viewportAspect);
  const height = Math.min(fitHeight, Math.max(fitHeight * 0.82, face.height * 3.2));
  const width = height * viewportAspect / sourceAspect;
  const left = Math.max(0, Math.min(1 - width, 1 - face.x - width / 2));
  const top = Math.max(0, Math.min(1 - height, face.y - height * 0.33));
  return { left, top, width, height };
}
