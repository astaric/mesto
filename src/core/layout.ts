/** Design size of the canvas. Every scene is laid out in these coordinates (the canvas is scaled to fit the screen). */
export const W = 2048;
export const H = 1536;

/** The canvas size that fills a screen: the screen's shape, never smaller than the design size in either direction. */
export function viewSize(screenWidth: number, screenHeight: number): { width: number; height: number } {
  if (!(screenWidth > 0 && screenHeight > 0)) return { width: W, height: H };
  const aspect = screenWidth / screenHeight;
  return aspect >= W / H ? { width: Math.round(H * aspect), height: H } : { width: W, height: Math.round(W / aspect) };
}
