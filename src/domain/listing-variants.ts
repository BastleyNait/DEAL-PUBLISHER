import type { PublishJob } from "./types.js";

/**
 * Variaciones chicas del aviso para cada ciudad extra.
 *
 * Facebook detecta como repetido el mismo aviso publicado en varias ciudades
 * y no lo deja salir. Cada ciudad recibe una versión con el título reordenado,
 * una línea de entrada con la ciudad, viñetas y cierre distintos, y las fotos
 * en otro orden (la portada siempre primero). Lo que se dice no cambia: mismas
 * specs, mismo precio, misma logística.
 *
 * `variant` es la posición de la ciudad en la lista: 0 (la ciudad principal,
 * Arequipa) publica el aviso original; las demás, una versión distinta. Es
 * determinístico, así un reintento repite la misma versión en la misma ciudad.
 */
export function listingFor(job: PublishJob, location: string, variant: number): PublishJob {
  if (variant <= 0) return job;
  const city = cityOf(location);
  return {
    ...job,
    title: titleVariant(job.title, variant, city),
    description: descriptionVariant(job.description, variant, city),
    imageUrls: photoOrder(job.imageUrls, variant),
  };
}

/** Marketplace corta los títulos largos: se mantiene debajo de este largo. */
const MAX_TITLE = 99;

export function cityOf(location: string): string {
  return (location.split(",")[0] ?? location).trim();
}

/**
 * "Laptop Lenovo — para AutoCAD — 16GB RAM, 512GB SSD" se reordena y cambia
 * de separadores; si no tiene partes, se le suma la ciudad al final.
 */
export function titleVariant(title: string, variant: number, city: string): string {
  const parts = title.split(/\s+[—–-]\s+/).map((p) => p.trim()).filter(Boolean);
  let out: string;
  if (parts.length >= 3) {
    const [head, use, ...rest] = parts;
    const specs = rest.join(", ");
    const forms = [
      `${head} — ${specs} — ${use}`,
      `${head} ${use} · ${specs}`,
      `${head}, ${use} | ${specs}`,
      `${head} (${specs}) ${use}`,
    ];
    out = forms[(variant - 1) % forms.length]!;
  } else if (parts.length === 2) {
    const [head, rest] = parts;
    const forms = [`${head} · ${rest}`, `${head} | ${rest}`, `${head}, ${rest}`, `${head} (${rest})`];
    out = forms[(variant - 1) % forms.length]!;
  } else {
    out = title;
  }
  // Con la ciudad al final si entra: ayuda a que no sea igual y a que la
  // encuentren los de esa ciudad.
  const withCity = `${out} · ${city}`;
  if (withCity.length <= MAX_TITLE) return withCity;
  return out.length <= MAX_TITLE ? out : `${out.slice(0, MAX_TITLE - 1).trimEnd()}…`;
}

const INTROS = [
  (c: string) => `📍 Envío a ${c} y a todo el Perú.`,
  // Solo lo que es cierto para cualquier ciudad: envíos a todo el Perú (la
  // entrega en persona es solo en Arequipa y ya lo dice el aviso).
  (c: string) => `📍 Disponible para ${c}: te la enviamos hasta tu ciudad.`,
  (c: string) => `📍 ¿Estás en ${c}? Hacemos envíos a todo el Perú.`,
  (c: string) => `📍 Atendemos pedidos desde ${c} con envío.`,
];
const SECTION_MARKS = ["🔸", "▪️", "🔷", "✅"];
const BULLETS = ["▪️", "✔️", "➤", "◾"];
const HEADER_MARKS = ["🔷", "💠", "⭐", "🟩"];
const LINK_LEADS = ["🔗 Más fotos y detalles:", "🛒 Ficha completa con fotos:", "👉 Mira todas las fotos aquí:", "🔎 Detalles y fotos:"];

export function descriptionVariant(description: string, variant: number, city: string): string {
  const i = (variant - 1) % INTROS.length;
  const pick = <T>(list: T[]): T => list[(variant - 1) % list.length]!;
  let text = description
    // m: la primera línea ahora es la de boleta y garantía; el encabezado 🟦 va después.
    .replace(/^🟦/mu, pick(HEADER_MARKS))
    .replace(/🔹/gu, pick(SECTION_MARKS))
    .replace(/^•/gmu, pick(BULLETS))
    .replace(/🛒 Mira fotos y detalles en:/u, pick(LINK_LEADS));
  text = `${INTROS[i]!(city)}\n\n${text}`;
  return text;
}

/** La portada (la primera foto, una foto real) queda primera; el resto rota según la variante. */
export function photoOrder(urls: string[], variant: number): string[] {
  if (urls.length <= 2) return urls;
  const [cover, ...rest] = urls;
  const k = variant % rest.length;
  return [cover!, ...rest.slice(k), ...rest.slice(0, k)];
}
