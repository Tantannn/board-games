import { describe, expect, it } from 'vitest';
import { clampZoom, pinchZoom, ZOOM_MAX, ZOOM_MIN } from '../zoomLogic';

describe('zoom', () => {
  it('clamps to the allowed range', () => {
    expect(clampZoom(0.2)).toBe(ZOOM_MIN);
    expect(clampZoom(10)).toBe(ZOOM_MAX);
    expect(clampZoom(Number.NaN)).toBe(ZOOM_MIN);
  });

  it('scales with finger distance', () => {
    expect(pinchZoom(1, 100, 200)).toBe(2);
    expect(pinchZoom(2, 200, 100)).toBe(1);
    expect(pinchZoom(1.5, 0, 50)).toBe(1.5);
  });
});
