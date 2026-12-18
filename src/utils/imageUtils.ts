/**
 * Maps any local `/src/assets/images/<name>.webp` asset to its responsive
 * `-sm.webp` variant (640px for hero banners, 360px for product cards & thumbnails).
 */
export function getSmallImageUrl(src: string): string {
  if (!src || !src.startsWith('/src/assets/images/')) return src;
  if (src.endsWith('-sm.webp')) return src;
  if (src.endsWith('.webp')) {
    return src.replace(/\.webp$/, '-sm.webp');
  }
  return src;
}

/**
 * Builds responsive srcSet for product cards & editorial tiles.
 */
export function getResponsiveSrcSet(src: string, isHero = false): string | undefined {
  if (!src || !src.startsWith('/src/assets/images/') || !src.endsWith('.webp')) {
    return undefined;
  }
  const small = getSmallImageUrl(src);
  return isHero ? `${small} 640w, ${src} 1280w` : `${small} 360w, ${src} 760w`;
}
