import { readFileSync } from "node:fs";
import sharp from "sharp";

/**
 * Portada de Marketplace: la foto real, cuadrada (1080×1080), con la
 * insignia "Incluye cargador nuevo" arriba a la derecha y nada más.
 * La misma insignia va sobre la portada en la tienda (REVOLT-LAP).
 */

const SIZE = 1080;
const MARGIN = 34;
const BADGE_W = 330;

const BADGE = readFileSync(new URL("../../assets/badge-cargador.png", import.meta.url));

/** La foto (JPG/PNG en bytes) convertida en portada con la insignia. Devuelve un JPG. */
export async function coverWithBadge(photo: Buffer): Promise<Buffer> {
  const badge = await sharp(BADGE).resize({ width: BADGE_W }).png().toBuffer();
  return sharp(photo)
    .rotate() // respeta la orientación EXIF de las fotos de celular
    .resize(SIZE, SIZE, { fit: "cover", position: "centre" })
    .composite([{ input: badge, top: MARGIN, left: SIZE - BADGE_W - MARGIN }])
    .jpeg({ quality: 90 })
    .toBuffer();
}
