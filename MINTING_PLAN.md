# WheelGen Minting Application Plan

## Overview

Transform WheelGen from an interactive generative art studio into an NFT minting platform where:
- Users can create artwork in the studio
- Artwork parameters (rings, strokes, colors, seed) are saved as traits
- Each artwork has a unique ID/URL that loads it in view-only mode
- View-only mode shows the artwork without any controls
- Artworks can be minted as ERC-721 NFTs on Base

## Current State Analysis

### What Already Exists
- ✅ Complete artwork state serialization (`autosave.ts`)
- ✅ Ring patterns with grammar system (`d`, `h`, `l`, `v`, `-`)
- ✅ Color palette system (HSB)
- ✅ Shape options (strokeWidth, rotation, size, curveIntensity, etc.)
- ✅ Random seed for generation (currently not captured)
- ✅ Solid.js reactive state management
- ✅ p5.js rendering engine

### What's Missing
- ❌ Random seed capture and storage
- ❌ Unique artwork ID generation
- ❌ URL parameter decoding for artwork loading
- ❌ View-only mode (no UI controls)
- ❌ Metadata generation from artwork state
- ❌ Minting integration (wallet connect, contract interaction)
- ❌ Artwork gallery/listing view

---

## Phase 1: Artwork ID & State Storage

### 1.1 Capture Random Seed
**File**: `src/store/artwork.ts`

```typescript
// Add to GlobalsState
export interface GlobalsState {
  randomness: number;
  strokeCount: number;
  colorBleed: number;
  globalStrokeWidth: number;
  randomSeed: number; // NEW
}

// Capture in initializeArtwork()
p.noiseSeed(p.random(1000));
p.randomSeed = Math.floor(p.random(1000000000)); // Capture this
```

### 1.2 Generate Unique Artwork ID
**New file**: `src/store/artworkId.ts`

```typescript
// Generate deterministic ID from artwork state hash
export function generateArtworkId(state: ArtworkState): string {
  const hash = hashArtworkState(state);
  return `WG${hash.substring(0, 12)}`; // e.g., WG1a2b3c4d5e6f
}

// Simple hash function for state
function hashArtworkState(state: ArtworkState): string {
  // Serialize and hash
  const serialized = JSON.stringify({
    rings: state.rings.map(r => ({
      r: r.radius,
      v: r.visible,
      g: r.grammarString
    })),
    palette: state.palette.map(c => ({
      h: c._getRed(),
      s: c._getGreen(),
      b: c._getBlue()
    })),
    globals: state.globals,
    innerDot: state.innerDot
  });
  
  return crypto.subtle.digest('SHA-256', serialized)
    .then(hash => Buffer.from(hash).toString('hex'));
}
```

### 1.3 URL Parameter System
**New file**: `src/store/urlState.ts`

```typescript
interface ArtworkURLParams {
  id?: string;  // Look up stored artwork
  data?: string; // Base64-encoded state for direct sharing
  mode?: 'edit' | 'view';
}

// Parse URL params on load
export function parseURLParams(): ArtworkURLParams {
  const params = new URLSearchParams(window.location.search);
  return {
    id: params.get('id') || undefined,
    data: params.get('data') || undefined,
    mode: (params.get('mode') as 'edit' | 'view') || 'edit'
  };
}

// Encode state to URL
export function encodeStateToURL(state: ArtworkState): string {
  const serialized = serializeArtwork(state);
  const base64 = btoa(JSON.stringify(serialized));
  return `?data=${base64}`;
}
```

### 1.4 Persistent Storage
**Modify**: `src/store/autosave.ts`

Add methods for artwork lookup by ID:
```typescript
class AutosaveService {
  // Store artworks by ID
  public saveArtworkWithId(id: string, state: ArtworkState): boolean {
    const key = `wheelgen_artwork_${id}`;
    const data = this.serializeArtwork(state);
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  }

  public loadArtworkById(id: string, p: p5): Partial<ArtworkState> | null {
    const key = `wheelgen_artwork_${id}`;
    const data = localStorage.getItem(key);
    if (!data) return null;
    const serialized = JSON.parse(data);
    return this.deserializeArtwork(serialized, p);
  }

  public listSavedArtworks(): string[] {
    const keys = Object.keys(localStorage);
    return keys
      .filter(k => k.startsWith('wheelgen_artwork_'))
      .map(k => k.replace('wheelgen_artwork_', ''));
  }
}
```

---

## Phase 2: View-Only Mode

### 2.1 View Mode Component
**New file**: `src/components/ViewMode.tsx`

```typescript
export const ViewMode: Component<{ p5Instance: p5 }> = (props) => {
  // Hide all UI controls
  // Show only the canvas
  // Add "Edit" button to return to studio

  return (
    <Show when={isViewMode()} fallback={<App {...props} />}>
      <div class="view-mode-container">
        <canvas id="artwork-canvas" />
        <div class="view-mode-controls">
          <button onClick={() => setMode('edit')}>✏️ Edit This Artwork</button>
          <button onClick={() => mintArtwork()}>💎 Mint as NFT</button>
        </div>
        <div class="artwork-info">
          <h1>WheelGen Artwork #{artworkId()}</h1>
          <p>Generated with {rings().length} rings</p>
        </div>
      </div>
    </Show>
  );
};
```

### 2.2 Mode Toggle
**Modify**: `src/store/artwork.ts`

```typescript
export const [appMode, setAppMode] = createSignal<'edit' | 'view'>('edit');

export function setMode(mode: 'edit' | 'view') {
  setAppMode(mode);
  if (mode === 'view') {
    const id = generateArtworkId(getCurrentArtworkState());
    window.history.pushState({}, '', `?id=${id}&mode=view`);
  } else {
    window.history.pushState({}, '', window.location.pathname);
  }
}
```

---

## Phase 3: Metadata Generation

### 3.1 Extract Traits from Artwork State
**New file**: `src/core/metadata.ts`

```typescript
export interface NFTMetadata {
  name: string;
  description: string;
  image: string; // IPFS hash after minting
  attributes: Trait[];
}

export interface Trait {
  trait_type: string;
  value: string | number;
  display_type?: 'number' | 'string';
}

export function generateMetadata(state: ArtworkState): NFTMetadata {
  const visibleRings = state.rings.filter(r => r.visible);
  
  return {
    name: `WheelGen #${generateArtworkId(state)}`,
    description: `Generative artwork created with WheelGen - ${visibleRings.length} concentric rings with calligraphic strokes.`,
    image: '', // Will be filled after image upload
    attributes: extractTraits(state)
  };
}

function extractTraits(state: ArtworkState): Trait[] {
  const traits: Trait[] = [];
  
  // Ring count
  const visibleRings = state.rings.filter(r => r.visible);
  traits.push({ trait_type: 'Ring Count', value: visibleRings.length, display_type: 'number' });
  
  // Main palette hue
  const mainColor = state.palette[0];
  traits.push({ trait_type: 'Primary Hue', value: Math.round(mainColor._getRed()) });
  
  // Innermost pattern
  const innermostRing = visibleRings[visibleRings.length - 1];
  if (innermostRing) {
    traits.push({ trait_type: 'Innermost Pattern', value: parsePatternName(innermostRing.grammarString) });
  }
  
  // Outermost pattern
  const outermostRing = visibleRings[0];
  if (outermostRing) {
    traits.push({ trait_type: 'Outermost Pattern', value: parsePatternName(outermostRing.grammarString) });
  }
  
  // Stroke types used
  const strokeTypes = new Set<string>();
  visibleRings.forEach(ring => {
    const pattern = ring.grammarString;
    if (pattern.includes('d')) strokeTypes.add('Diamond');
    if (pattern.includes('h')) strokeTypes.add('Horizontal Hook');
    if (pattern.includes('l')) strokeTypes.add('L-Stroke');
    if (pattern.includes('v')) strokeTypes.add('Vertical Hook');
    if (pattern.includes('-')) strokeTypes.add('Solid Ring');
  });
  traits.push({ trait_type: 'Stroke Types', value: Array.from(strokeTypes).join(', ') });
  
  // Color palette
  traits.push({ trait_type: 'Palette Size', value: state.palette.length, display_type: 'number' });
  
  // Random seed
  traits.push({ trait_type: 'Seed', value: state.globals.randomSeed });
  
  return traits;
}

function parsePatternName(grammar: string): string {
  if (grammar === '-') return 'Solid Ring';
  if (grammar.startsWith('d')) return 'Diamonds';
  if (grammar.startsWith('h')) return 'Horizontal Hooks';
  if (grammar.startsWith('l')) return 'L-Strokes';
  if (grammar.startsWith('v')) return 'Vertical Hooks';
  return 'Mixed Pattern';
}
```

### 3.2 Generate Metadata JSON
```typescript
export function metadataToJSON(metadata: NFTMetadata): string {
  return JSON.stringify(metadata, null, 2);
}

export function downloadMetadata(metadata: NFTMetadata) {
  const blob = new Blob([metadataToJSON(metadata)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${metadata.name}.json`;
  a.click();
}
```

---

## Phase 4: Image Export

### 4.1 High-Res Export
**Modify**: `src/components/DownloadTab.tsx`

```typescript
export function exportHighResImage(p: p5, scale = 4): void {
  const originalWidth = p.width;
  const originalHeight = p.height;
  
  // Temporarily resize canvas
  p.resizeCanvas(originalWidth * scale, originalHeight * scale);
  
  // Redraw at high resolution
  renderArtwork(p);
  
  // Export
  const canvas = document.querySelector('canvas') as HTMLCanvasElement;
  const dataUrl = canvas.toDataURL('image/png');
  downloadImage(dataUrl, `${generateArtworkId(state)}_4x.png`);
  
  // Restore original size
  p.resizeCanvas(originalWidth, originalHeight);
  renderArtwork(p);
}
```

---

## Phase 5: Minting Integration

### 5.1 Wallet Connection
**New file**: `src/core/minting.ts`

```typescript
import { createWalletClient, custom } from 'viem';
import { base } from 'viem/chains';

// For now, use window.ethereum
let walletClient: any = null;

export async function connectWallet(): Promise<string | null> {
  if (!window.ethereum) {
    alert('Please install MetaMask or another Web3 wallet');
    return null;
  }
  
  try {
    const accounts = await window.ethereum.request({ 
      method: 'eth_requestAccounts' 
    });
    return accounts[0];
  } catch (error) {
    console.error('Wallet connection failed:', error);
    return null;
  }
}

export function isConnected(): boolean {
  return walletClient !== null;
}
```

### 5.2 Manifold Integration (Recommended)

Manifold is ideal for generative art mints on Base:
- Creator Studio for contract deployment
- Claim pages for minting
- Lazy minting (no gas for creator)
- ERC-721 standard

**Setup**:
1. Deploy ERC-721 contract via Manifold Creator Studio
2. Enable "Mintable" extension
3. Use Manifold Mint API for claim URLs

```typescript
export async function mintWithManifold(
  imageUrl: string,   // IPFS hash
  metadataUrl: string // IPFS hash
): Promise<string> {
  // Call Manifold Mint API
  // This would require a backend API key or client-side integration
  // Returns claim URL
  
  const response = await fetch('https://api.manifoldxyz.com/...', {
    method: 'POST',
    body: JSON.stringify({
      network: 'base',
      contractAddress: '0x...',
      image: imageUrl,
      metadata: metadataUrl,
      quantity: 1
    })
  });
  
  return response.json().claimUrl;
}
```

### 5.3 Alternative: Direct Contract Mint

```typescript
import { writeContract } from 'viem';
import { parseAbi } from 'viem';

const CONTRACT_ABI = parseAbi([
  'function mint(address to, uint256 tokenId) external',
  'function tokenURI(uint256 tokenId) external view returns (string)'
]);

export async function mintDirect(
  contractAddress: string,
  tokenId: number
): Promise<`0x${string}> {
  const hash = await writeContract(walletClient, {
    address: contractAddress as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'mint',
    args: [await walletClient.getAddresses()[0], tokenId]
  });
  
  return hash;
}
```

---

## Phase 6: Backend API (Optional but Recommended)

For production, you'll want a backend to:
1. Store artwork metadata
2. Serve artwork images
3. Handle minting transactions
4. IPFS uploads

### 6.1 Simple Backend Structure

```
/api
  ├── /artwork/:id          # Get artwork by ID
  ├── /artwork              # Create new artwork
  ├── /mint                # Initiate mint
  └── /gallery             # List all artworks
```

### 6.2 Artwork Storage

```typescript
// POST /api/artwork
{
  state: ArtworkState,
  metadata: NFTMetadata,
  image: base64Image
}

// Response
{
  id: string,
  ipfsHash: string,
  metadataHash: string
}
```

---

## Implementation Priority

### Week 1: Foundation
1. ✅ Capture random seed
2. ✅ Generate artwork IDs
3. ✅ URL parameter parsing
4. ✅ Basic view mode (no controls)

### Week 2: Metadata & Export
1. ✅ Extract traits from artwork
2. ✅ Generate metadata JSON
3. ✅ High-res image export
4. ✅ Artwork persistence (localStorage → DB)

### Week 3: Minting Integration
1. ✅ Wallet connection
2. ✅ Manifold contract setup
3. ✅ IPFS upload (metadata + image)
4. ✅ Mint transaction flow

### Week 4: Polish
1. ✅ Gallery view
2. ✅ Share functionality
3. ✅ Optimistic UI updates
4. ✅ Error handling

---

## Technical Considerations

### IPFS Upload Options
- **Pinata**: Easy API, generous free tier
- **Web3.storage**: Built on Filecoin, free
- **NFT.storage**: Long-term guarantee, free

### URL Length Limits
- Base64 encoding ~2x JSON size
- Consider compression for long URLs
- For production: store state server-side, use short IDs

### Gas Fees on Base
- ERC-721 mint: ~$0.01
- Metadata upload: free via IPFS
- Claim page setup: one-time

---

## File Structure (New)

```
src/
├── store/
│   ├── artworkId.ts       # ID generation
│   ├── urlState.ts       # URL params
│   └── minting.ts       # Wallet & minting
├── core/
│   ├── metadata.ts       # Trait extraction
│   └── ipfs.ts          # IPFS upload
├── components/
│   ├── ViewMode.tsx      # View-only component
│   ├── MintControls.tsx  # Mint UI
│   └── Gallery.tsx      # Artwork gallery
└── pages/
    ├── Edit.tsx          # Studio mode
    └── View.tsx          # View mode
```

---

## Success Metrics

- [ ] Artwork can be shared via URL (/?id=WGxxx)
- [ ] View mode displays artwork without controls
- [ ] Metadata correctly extracts all traits
- [ ] Wallet connects successfully
- [ ] Mint transaction completes
- [ ] NFT metadata displays correctly on OpenSea/Blur
- [ ] Image quality is high-res (4096x4096+)

---

## Open Questions

1. **Contract**: Deploy new ERC-721 on Base or use existing?
2. **Price**: Fixed price or auction?
3. **Edition**: 1/1 or editions?
4. **Storage**: localStorage only, or database backend?
5. **IPFS**: Upload immediately on save or on mint?

---

## Next Steps

1. Review this plan
2. Decide on storage/backend approach
3. Set up Manifold contract on Base
4. Begin Phase 1 implementation
