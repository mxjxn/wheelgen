import type { SerializedArtwork } from '../store/saveSlots';

const STATE_PLACEHOLDER = '__WHEELGEN_STATE__';

/**
 * Generate standalone HTML with artwork state baked in.
 * The template should be the viewer build output (viewer.html) containing __WHEELGEN_STATE__ placeholder.
 */
export function generateStandaloneHtml(
  serialized: SerializedArtwork,
  templateHtml: string
): string {
  const stateJson = JSON.stringify(serialized);
  return templateHtml.replace(STATE_PLACEHOLDER, stateJson);
}
