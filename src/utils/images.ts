// Stable image URL generators backed by free placeholder services.
// Same seed → same image, so the UI doesn't flicker between renders.

const PICSUM = 'https://picsum.photos/seed';
const PRAVATAR = 'https://i.pravatar.cc/400?u=';

function clean(seed: string): string {
  return encodeURIComponent(seed.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
}

/** Portrait 3:4 — designs, catalog covers */
export function designImage(seed: string): string {
  return `${PICSUM}/${clean(`itta-${seed}`)}/600/800`;
}

/** Square — fabrics, portfolio thumbs */
export function squareImage(seed: string): string {
  return `${PICSUM}/${clean(`itta-${seed}`)}/600/600`;
}

/** Landscape — hero slides */
export function landscapeImage(seed: string): string {
  return `${PICSUM}/${clean(`itta-${seed}`)}/800/400`;
}

/** Avatar — face photo */
export function avatarImage(seed: string): string {
  return `${PRAVATAR}${clean(seed)}`;
}
