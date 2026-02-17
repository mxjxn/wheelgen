/**
 * Standalone viewer entry - renders artwork from embedded JSON state.
 * No UI controls, view-only. Used for minted artwork display.
 */
import p5 from 'p5';
import { saveSlotService } from './store/saveSlots';
import { drawInnerDot } from './model/inner-dot';
import type { SerializedArtwork } from './store/saveSlots';

const STATE_PLACEHOLDER = '__WHEELGEN_STATE__';

function getEmbeddedState(): SerializedArtwork | null {
  const el = document.getElementById('wheelgen-state');
  if (!el || !el.textContent) return null;
  try {
    const raw = el.textContent.trim();
    if (raw === STATE_PLACEHOLDER) return null;
    return JSON.parse(raw) as SerializedArtwork;
  } catch {
    return null;
  }
}

function mountViewerSketch(container: HTMLElement) {
  const serialized = getEmbeddedState();
  if (!serialized) {
    container.innerHTML = '<p style="color:#888;padding:2rem;">No artwork state found.</p>';
    return;
  }

  const sketch = (p: p5) => {
    let state: { rings: any[]; palette: p5.Color[]; innerDot: any; backgroundColor: p5.Color | null } | null = null;

    p.setup = () => {
      const size = Math.min(window.innerWidth, window.innerHeight, 1024);
      p.createCanvas(size, size);
      p.noLoop();
      p.background(0);

      state = saveSlotService.deserializeFromData(serialized, p) as any;
      if (!state) return;
      p.redraw();
    };

    p.draw = () => {
      if (!state) return;

      if (state.backgroundColor) {
        p.background(state.backgroundColor);
      } else {
        p.background(0);
      }

      p.push();
      p.translate(p.width / 2, p.height / 2);

      for (const r of state.rings) {
        if (r.visible) r.display(p, 1.0);
      }

      if (state.innerDot?.visible && state.innerDot?.radius > 0) {
        drawInnerDot(p, state.palette, state.innerDot, 1.0);
      }

      p.pop();
    };
  };

  new p5(sketch, container);
}

const container = document.getElementById('viewer-container');
if (container) {
  mountViewerSketch(container);
}
