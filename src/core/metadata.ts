import type { SerializedArtwork, SerializedColor } from '../store/saveSlots';
import { generateArtworkId } from '../store/artworkId';

export interface NFTMetadata {
  name: string;
  description: string;
  image: string;
  animation_url?: string;
  attributes: Trait[];
}

export interface Trait {
  trait_type: string;
  value: string | number;
  display_type?: 'number' | 'string';
}

function parsePatternName(grammar: string): string {
  if (!grammar || grammar === '-') return 'Solid Ring';
  if (grammar.startsWith('d')) return 'Diamonds';
  if (grammar.startsWith('h')) return 'Horizontal Hooks';
  if (grammar.startsWith('l')) return 'L-Strokes';
  if (grammar.startsWith('v')) return 'Vertical Hooks';
  return 'Mixed Pattern';
}

function getHueFromColor(c: SerializedColor): number {
  if (c.h !== undefined) return Math.round(c.h);
  if (c.r !== undefined && c.g !== undefined && c.b !== undefined) {
    const r = c.r / 255;
    const g = c.g / 255;
    const b = c.b / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max === min) return 0;
    let h = 0;
    const d = max - min;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
    return Math.round(h * 360);
  }
  return 0;
}

export function generateMetadata(
  serialized: SerializedArtwork,
  imageIpfsUrl: string,
  htmlIpfsUrl?: string
): NFTMetadata {
  const artworkId = generateArtworkId(serialized);
  const visibleRings = serialized.rings.filter((r) => r.visible);

  const traits: Trait[] = [
    { trait_type: 'Ring Count', value: visibleRings.length, display_type: 'number' },
    { trait_type: 'Palette Size', value: serialized.palette.length, display_type: 'number' },
    { trait_type: 'Seed', value: serialized.globals?.randomSeed ?? 0, display_type: 'number' },
  ];

  if (serialized.palette.length > 0) {
    const mainHue = getHueFromColor(serialized.palette[0]);
    traits.push({ trait_type: 'Primary Hue', value: mainHue, display_type: 'number' });
  }

  const innermostRing = visibleRings[visibleRings.length - 1];
  if (innermostRing) {
    traits.push({
      trait_type: 'Innermost Pattern',
      value: parsePatternName(innermostRing.grammarString),
    });
  }

  const outermostRing = visibleRings[0];
  if (outermostRing) {
    traits.push({
      trait_type: 'Outermost Pattern',
      value: parsePatternName(outermostRing.grammarString),
    });
  }

  const strokeTypes = new Set<string>();
  visibleRings.forEach((ring) => {
    const pattern = ring.grammarString;
    if (pattern.includes('d')) strokeTypes.add('Diamond');
    if (pattern.includes('h')) strokeTypes.add('Horizontal Hook');
    if (pattern.includes('l')) strokeTypes.add('L-Stroke');
    if (pattern.includes('v')) strokeTypes.add('Vertical Hook');
    if (pattern.includes('-')) strokeTypes.add('Solid Ring');
  });
  if (strokeTypes.size > 0) {
    traits.push({ trait_type: 'Stroke Types', value: Array.from(strokeTypes).join(', ') });
  }

  const metadata: NFTMetadata = {
    name: `WheelGen #${artworkId}`,
    description: `Generative artwork created with WheelGen - ${visibleRings.length} concentric rings with calligraphic strokes.`,
    image: imageIpfsUrl,
    attributes: traits,
  };

  if (htmlIpfsUrl) {
    metadata.animation_url = htmlIpfsUrl;
  }

  return metadata;
}

export function metadataToJSON(metadata: NFTMetadata): string {
  return JSON.stringify(metadata, null, 2);
}
