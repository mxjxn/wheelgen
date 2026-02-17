import type { SerializedArtwork } from './saveSlots';

/**
 * Generate a deterministic artwork ID from serialized state.
 * Uses SHA-256 hash of the serialized JSON, truncated to 12 hex chars.
 */
export async function generateArtworkIdAsync(serialized: SerializedArtwork): Promise<string> {
  const json = JSON.stringify(serialized);
  const encoder = new TextEncoder();
  const data = encoder.encode(json);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `WG${hashHex.substring(0, 12)}`;
}

/**
 * Synchronous fallback for environments without crypto.subtle (e.g. Node < 19).
 * Uses a simple djb2-style hash - less collision-resistant but deterministic.
 */
export function generateArtworkIdSync(serialized: SerializedArtwork): string {
  const json = JSON.stringify(serialized);
  let hash = 5381;
  for (let i = 0; i < json.length; i++) {
    hash = ((hash << 5) + hash) + json.charCodeAt(i);
  }
  const hex = Math.abs(hash).toString(16);
  return `WG${hex.substring(0, 12).padStart(12, '0')}`;
}

/**
 * Generate artwork ID. Prefers async crypto.subtle when available.
 */
export function generateArtworkId(serialized: SerializedArtwork): string {
  return generateArtworkIdSync(serialized);
}
