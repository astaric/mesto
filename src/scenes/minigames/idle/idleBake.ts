import Phaser from 'phaser';

// Phaser re-processes every shape of a Graphics on every frame, which is most of the idle sawmill's CPU time where there are many of them
// (log piles, vehicles, trees). What changes only now and then is therefore drawn once into a texture (on the GPU) and shown as an Image.
// The drawing functions are the same ones: they draw into a Graphics that is never shown.

/** The part of the drawing's coordinates a texture holds. Whatever is drawn outside it is cut off. */
export interface Box { x: number; y: number; w: number; h: number }

/** Texture pixels per unit of the drawing: sharp when zoomed in, and the edges are smoothed when it is shown smaller. */
const RES = 1.5;
/** The scale of an image from `show`: multiply by this to scale the drawing. */
export const BAKED_SCALE = 1 / RES;

type Draw = (g: Phaser.GameObjects.Graphics) => void;

/** The textures of one visit to the scene: they are removed when it shuts down (textures outlive scenes). */
export class Bakery {
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly keys: string[] = [];
  private readonly pictures = new Map<string, string>();

  constructor(private readonly scene: Phaser.Scene) {
    this.pen = scene.make.graphics({}, false).setScale(RES);
    scene.events.once('shutdown', () => {
      this.keys.forEach((k) => scene.textures.remove(k));
      this.pen.destroy();
    });
  }

  /** A new empty texture that holds `box`. */
  texture(box: Box): string {
    const key = `idle-baked-${this.keys.length}`;
    this.scene.textures.addDynamicTexture(key, Math.ceil(box.w * RES), Math.ceil(box.h * RES));
    this.keys.push(key);
    return key;
  }

  /** Draws the texture anew: `run` gets an empty Graphics. */
  paint(key: string, box: Box, run: Draw): void {
    const tex = this.scene.textures.get(key) as Phaser.Textures.DynamicTexture;
    this.pen.clear();
    run(this.pen);
    tex.clear().draw(this.pen, -box.x * RES, -box.y * RES).render();
  }

  /** The texture of a picture that comes back again and again (`name` says which): painted the first time, then kept. */
  picture(name: string, box: Box, run: Draw): string {
    let key = this.pictures.get(name);
    if (!key) {
      key = this.texture(box);
      this.paint(key, box, run);
      this.pictures.set(name, key);
    }
    return key;
  }

  /** An image of a texture that holds `box`, placed like a Graphics: its position is the drawing's (0, 0). Several may show one texture. */
  show(key: string, box: Box): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, key).setOrigin(-box.x / box.w, -box.y / box.h).setScale(BAKED_SCALE);
  }
}
