import { supabase } from '~/lib/supabase';

type ImageSize = 'thumb' | 'card' | 'hero' | 'full';

const SIZE_CONFIG: Record<ImageSize, { width: number; height: number; quality: number }> = {
  /** Product card thumbnail in grid (120px displayed, 2x for retina) */
  thumb: { width: 240, height: 240, quality: 75 },
  /** Vendor card hero or product detail (medium) */
  card: { width: 600, height: 400, quality: 80 },
  /** Vendor hero banner (wide) */
  hero: { width: 800, height: 400, quality: 80 },
  /** Full resolution (product detail zoom) */
  full: { width: 800, height: 800, quality: 85 },
};

/**
 * Get a Supabase storage URL with on-the-fly image transformations.
 * Returns null if the path is null/undefined.
 *
 * @param path - Storage path like "products/abc123.webp"
 * @param size - Preset size: 'thumb' | 'card' | 'hero' | 'full'
 */
export function getImageUrl(path: string | null | undefined, size: ImageSize = 'thumb'): string | null {
  if (!path) return null;

  // If it's already a full URL (e.g., from image_url column), return as-is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  const config = SIZE_CONFIG[size];
  const { data } = supabase.storage.from('images').getPublicUrl(path, {
    transform: {
      width: config.width,
      height: config.height,
      quality: config.quality,
    },
  });

  return data.publicUrl;
}
