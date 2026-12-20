/** Design size of the canvas. Every scene is laid out in these coordinates (the canvas is scaled to fit the screen). */
export const W = 2048;
export const H = 1536;

/** How far backgrounds are drawn past the design area, so they reach the edges of any screen. */
export const BLEED = 2000;

/** Parts of the screen covered by the system (status bar, Dynamic Island, home indicator), in CSS px. */
export interface Insets { top: number; right: number; bottom: number; left: number }
export interface Box { x: number; y: number; width: number; height: number }

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** The canvas that fills a screen: its size (the screen's shape, never smaller than the design size), the `safe` part
 *  of it that the system does not cover, which is always big enough for the design area, and where the design area
 *  goes to be in the middle of that part (`origin`). `safe` and `origin` are in canvas coordinates. */
export function fitScreen(screenWidth: number, screenHeight: number, insets: Insets = NO_INSETS): { width: number; height: number; safe: Box; origin: { x: number; y: number } } {
  const { top, right, bottom, left } = insets;
  const w = screenWidth - left - right, h = screenHeight - top - bottom;
  if (!(w > 0 && h > 0)) return { width: W, height: H, safe: { x: 0, y: 0, width: W, height: H }, origin: { x: 0, y: 0 } };
  const k = Math.max(W / w, H / h); // canvas units per CSS px
  const safe = { x: left * k, y: top * k, width: w * k, height: h * k };
  return {
    width: Math.round(screenWidth * k), height: Math.round(screenHeight * k), safe,
    origin: { x: safe.x + (safe.width - W) / 2, y: safe.y + (safe.height - H) / 2 },
  };
}
