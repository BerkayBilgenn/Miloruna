// Touch devices render fewer pixels and keep the 3D camera and gestures.
export const compactRendering = matchMedia('(pointer: coarse)').matches
  || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4);

export function canvasDensity(width, height, { desktopRatio = 2, desktopPixels = 2304000,
  compactRatio = 1.4, compactPixels = 720000 } = {}) {
  const ratio = compactRendering ? compactRatio : desktopRatio;
  const pixels = compactRendering ? compactPixels : desktopPixels;
  return Math.min(devicePixelRatio || 1, ratio, Math.sqrt(pixels / (width * height)));
}
