---
name: WheelGen Minting Service
overview: Transform WheelGen into a full minting service with Farcaster mini-app, Pinata storage (metadata + HTML + preview image), dual-chain minting (Base 10k @ 0.0005, ETH 100 @ 0.01), and a mini-app-first experience that works identically on web.
todos: []
isProject: false
---

# WheelGen Minting Service Plan

## Architecture Overview

```mermaid
flowchart TB
    subgraph UserFlow [User Flow]
        Studio[WheelGen Studio]
        View[View Mode]
        Mint[Mint Flow]
        Studio -->|Save / Prepare| View
        View -->|Mint as NFT| Mint
    end

    subgraph Backend [Backend Services]
        API[Next.js API Routes]
        Pinata[Pinata IPFS]
        BaseContract[Base ERC-721]
        EthContract[ETH ERC-721]
    end

    subgraph Deliverables [Mint Deliverables]
        Metadata[JSON Metadata]
        HTML[Standalone HTML]
        Preview[PNG/JPG Preview]
    end

    Mint --> API
    API -->|Upload| Pinata
    API -->|Deploy| BaseContract
    API -->|Deploy| EthContract
    Pinata --> Metadata
    Pinata --> HTML
    Pinata --> Preview
```



## Key Requirements Summary


| Requirement        | Implementation                                                       |
| ------------------ | -------------------------------------------------------------------- |
| Metadata file      | JSON with traits from artwork state (rings, palette, seed, patterns) |
| Baked-in HTML      | Standalone HTML with params embedded, renders identically to studio  |
| Preview image      | PNG or JPG render matching artwork (for OpenSea/metadata)            |
| Pinata storage     | Metadata, HTML, and preview image uploaded via Pinata API            |
| Base mint          | 10,000 supply @ 0.0005 each                                          |
| ETH mint           | 100 supply @ 0.01 each                                               |
| Farcaster mini-app | frames.js Next.js app, mini-app first                                |
| Web parity         | Same app works in Warpcast in-app browser and regular browser        |


---

## Phase 1: Artwork State and Export Pipeline

### 1.1 Capture Random Seed and Artwork ID

**Files**: `[src/store/artwork.ts](.openclaw/workspace/wheelgen/src/store/artwork.ts)`, new `src/store/artworkId.ts`

- Add `randomSeed` to `GlobalsState` in artwork.ts; capture in `initializeArtwork()` via `p.randomSeed` (p5 uses `noiseSeed` and `random` - need deterministic seed for reproducibility).
- Create `generateArtworkId(state)` - deterministic hash from serialized state (SHA-256 of JSON) → short ID like `WG1a2b3c4d5e6f`.
- Extend `SerializedArtwork` in `[src/store/autosave.ts](.openclaw/workspace/wheelgen/src/store/autosave.ts)` / `[src/store/saveSlots.ts](.openclaw/workspace/wheelgen/saveSlots.ts)` to include `randomSeed` and any fields needed for exact replay.

### 1.2 Standalone HTML Generator

**New**: `src/core/standalone-html.ts`, build script or API route

- Use existing `[vite-plugin-singlefile](.openclaw/workspace/wheelgen/vite.config.ts)` output as base.
- Create a **viewer build** that:
  - Accepts artwork state via embedded JSON in a `<script type="application/json" id="wheelgen-state">` tag.
  - Renders only the canvas (no UI controls).
  - Uses same p5 sketch + render logic from `[src/core/p5-sketch.ts](.openclaw/workspace/wheelgen/src/core/p5-sketch.ts)`.
- Generator: given `SerializedArtwork`, produce full HTML string with state baked in. Options:
  - **Build-time**: Vite plugin that injects state at build.
  - **Runtime**: Node script or API that reads base HTML template, injects state JSON, returns HTML string for upload.

### 1.3 High-Res Preview Image Export

**Files**: `[src/core/download-service.ts](.openclaw/workspace/wheelgen/src/core/download-service.ts)`, new `src/core/preview-render.ts`

- Extend `DownloadService` or add `exportHighResPreview(p, state, size?)` that:
  - Renders at target size (e.g. 1024x1024 or 2048x2048 for NFT preview).
  - Returns PNG or JPG as `Blob` or base64 for API upload.
- Ensure render is deterministic from state (same seed → same image).

---

## Phase 2: Metadata and Pinata Integration

### 2.1 Metadata Generation

**New**: `src/core/metadata.ts`

- `NFTMetadata` interface: `name`, `description`, `image` (IPFS URL), `attributes` (traits).
- `generateMetadata(state, imageIpfsUrl, htmlIpfsUrl?)`: Extract traits from state:
  - Ring count, primary hue, innermost/outermost pattern, stroke types, palette size, seed.
- `metadataToJSON(metadata)`: JSON string for upload.

### 2.2 Pinata Upload Service

**New**: `src/core/pinata.ts` (client) + API route (server)

- **Client**: Not used directly (API key must stay server-side).
- **Server** (Next.js API): `POST /api/pinata/upload`:
  - Accepts: `metadata` (JSON), `html` (string), `previewImage` (base64 or Blob).
  - Uses Pinata API (e.g. `pinFileToIPFS`, `pinJSONToIPFS`) to upload.
  - Returns: `{ metadataCid, htmlCid, imageCid }` (IPFS CIDs).
- Pinata API key provided by user via env (e.g. `PINATA_API_KEY`, `PINATA_JWT`).

---

## Phase 3: Farcaster Mini-App (frames.js + Next.js)

### 3.1 Project Structure

**New**: `apps/mini-app/` (or `mini-app/`) as Next.js app with frames.js.

```
apps/mini-app/
├── app/
│   ├── layout.tsx
│   ├── page.tsx              # Main entry (studio or redirect)
│   ├── studio/
│   │   └── page.tsx          # Embed wheelgen studio (iframe or component)
│   ├── view/
│   │   └── [id]/
│   │       └── page.tsx      # View artwork by ID
│   ├── mint/
│   │   └── page.tsx          # Mint flow UI
│   ├── frame/                # Frames (per user rule: each frame = own directory)
│   │   ├── route.tsx         # GET + POST handler
│   │   └── action/
│   │       └── route.tsx     # Cast actions
│   └── api/
│       ├── pinata/
│       │   └── upload/
│       │       └── route.ts
│       ├── mint/
│       │   └── route.ts      # Initiate mint (Base or ETH)
│       └── artwork/
│           └── [id]/
│               └── route.ts  # Fetch artwork metadata/state
├── package.json
└── next.config.js
```

- Per user rule: each frame route has its own directory with `route.js` exporting GET and/or POST; cast actions in `myRoute/action/route.js`.

### 3.2 Frame Routes

- **Frame home** (`/frame`): Shows preview of WheelGen, CTA to "Open Studio" or "Mint".
- **Frame mint** (`/frame/mint` or similar): Shows artwork preview, chain selector (Base / ETH), mint button.
- Use frames.js `getFrameMetadata`, `FrameButton`, etc. for Warpcast embedding.

### 3.3 Mini-App First, Web Parity

- Same URLs work in Warpcast in-app browser and regular browser.
- Responsive layout; touch-friendly for mobile.
- WheelGen studio: embed via iframe pointing to deployed wheelgen (e.g. `wheelgen.art`) or serve from same origin if integrated.

---

## Phase 4: Smart Contracts and Minting

### 4.1 Contract Strategy

- **Base**: ERC-721, 10,000 max supply, 0.0005 ETH mint price.
- **Ethereum**: ERC-721, 100 max supply, 0.01 ETH mint price.
- Options: Manifold, Zora, or custom deployment. Manifold Creator Studio can deploy both; Zora supports Base + ETH.

### 4.2 Mint Flow

1. User selects chain (Base / ETH).
2. Client calls `POST /api/mint` with: `artworkState`, `chain`, `walletAddress`.
3. API:
  - Generates metadata, HTML, preview image.
  - Uploads to Pinata; gets CIDs.
  - Returns transaction params or redirects to claim URL.
4. Client (or frame) triggers wallet (e.g. wagmi/viem) to sign and send mint tx.
5. On success, record mint (optional DB) and show confirmation.

### 4.3 Wallet Integration

- Use `wagmi` + `viem` for Base and Ethereum.
- Support injected wallet (MetaMask, etc.) and optionally WalletConnect for mobile.

---

## Phase 5: Integration and Deployment

### 5.1 Monorepo Layout (Recommended)

```
wheelgen/                    # Existing Vite/Solid app
├── src/
│   ├── core/
│   │   ├── metadata.ts
│   │   ├── pinata.ts        # Types only; actual upload server-side
│   │   ├── standalone-html.ts
│   │   └── preview-render.ts
│   └── ...
├── apps/
│   └── mini-app/            # Next.js + frames.js
└── package.json             # Workspace root
```

Or sibling structure: `wheelgen/` and `wheelgen-mini-app/` in same parent.

### 5.2 Environment Variables

- `PINATA_API_KEY` or `PINATA_JWT` (user to provide).
- `NEXT_PUBLIC_BASE_CONTRACT`, `NEXT_PUBLIC_ETH_CONTRACT` (optional).
- `WHEELGEN_ORIGIN` for iframe embedding.

### 5.3 Deployment

- WheelGen studio: existing (e.g. GitHub Pages, Vercel).
- Mini-app: Vercel or similar for Next.js.
- Ensure CORS and frame security headers for Warpcast.

---

## Implementation Order

1. **Artwork ID + seed capture** – Foundation for deterministic outputs.
2. **Metadata generation** – Traits from state.
3. **Standalone HTML generator** – Baked-in params for minted artwork.
4. **Preview image export** – High-res PNG/JPG for metadata.
5. **Pinata API route** – Upload metadata, HTML, image.
6. **Next.js + frames.js scaffold** – Mini-app structure.
7. **Frame routes** – Home, mint CTA.
8. **Mint API + wallet integration** – Base and ETH.
9. **Contract deployment** – Base + ETH ERC-721.
10. **End-to-end mint flow** – Studio → View → Mint → Pinata → Chain.

---

## Open Questions

1. **Cryptoart Monorepo reference**: The Cryptoart Monorepo MVP is not in this workspace. If you have a specific repo path or can share its structure, the mini-app can mirror it more closely.
2. **Contract deployment**: Prefer Manifold, Zora, or custom Solidity? Affects API and integration.
3. **Mint recording**: Store mint history (tokenId, chain, artworkId) in DB or only on-chain?
4. **Viewer HTML hosting**: Serve from Pinata only, or also from your own CDN for redundancy?

