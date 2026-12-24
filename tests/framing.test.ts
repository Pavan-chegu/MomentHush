import { describe, expect, it } from 'vitest';
import { previewCrop } from '@/services/camera/framing';

describe('preview auto-framing', () => {
  it('follows the mirrored horizontal face position without cropping the lower preview unnecessarily', () => {
    const crop = previewCrop({ x: 0.25, y: 0.33, height: 0.15 }, 16 / 9, 16 / 9);
    expect(crop.left).toBeCloseTo(0.18);
    expect(crop.top).toBeCloseTo(0.33 - 0.82 * 0.33);
    expect(crop.height).toBeCloseTo(0.82);
  });

  it('clamps to the source frame and keeps nearby faces at the widest available view', () => {
    const crop = previewCrop({ x: 0.04, y: 0.8, height: 0.32 }, 4 / 3, 16 / 9);
    expect(crop.width).toBeCloseTo(1);
    expect(crop.height).toBeCloseTo(0.75);
    expect(crop.left + crop.width).toBeLessThanOrEqual(1);
    expect(crop.top + crop.height).toBeLessThanOrEqual(1);
  });
});
