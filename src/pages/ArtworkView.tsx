// Artwork detail view - shows a specific artwork with embed support
import { createResource, Show, onMount } from 'solid-js';
import { artworkAPI } from '../services/apiClient';
import { useParams, navigate } from '../components/Router';
import { deserializeArtwork } from '../store/saveSlots';
import { mountSketch } from '../core/p5-sketch';
import type { Artwork } from '../types/api';
import './ArtworkView.css';

export function ArtworkView() {
  const params = useParams('/art/:id');
  let canvasContainer: HTMLDivElement | undefined;

  const [artwork] = createResource(
    () => params.id,
    async (id: string) => {
      const response = await artworkAPI.get(id);
      return response;
    }
  );

  // Render artwork when loaded
  onMount(() => {
    const checkAndRender = () => {
      const data = artwork();
      if (data?.success && data.artwork && canvasContainer) {
        renderArtwork(data.artwork);
      }
    };

    // Watch for artwork data changes
    const interval = setInterval(checkAndRender, 100);

    return () => clearInterval(interval);
  });

  const renderArtwork = (art: Artwork) => {
    if (!canvasContainer) return;

    // Clear existing canvas
    canvasContainer.innerHTML = '';

    // Mount p5 sketch
    const api = mountSketch(canvasContainer);

    // Wait for p5 instance
    const waitForP5 = () => {
      const p5Instance = api.getP();
      if (p5Instance && p5Instance._renderer) {
        // Deserialize and render the artwork
        try {
          deserializeArtwork(art.data, p5Instance);
          api.redraw();
        } catch (error) {
          console.error('Error rendering artwork:', error);
        }
      } else {
        setTimeout(waitForP5, 50);
      }
    };

    waitForP5();
  };

  return (
    <div class="artwork-view-container">
      <Show
        when={!artwork.loading}
        fallback={<div class="loading">Loading artwork...</div>}
      >
        <Show
          when={artwork()?.success && artwork()!.artwork}
          fallback={
            <div class="error">
              <p>Artwork not found</p>
              <button onClick={() => navigate('/gallery')}>Back to Gallery</button>
            </div>
          }
        >
          {() => {
            const art = artwork()!.artwork!;
            return (
              <div class="artwork-view">
                <header class="artwork-header">
                  <button onClick={() => navigate('/gallery')} class="back-button">
                    ← Back to Gallery
                  </button>
                  <div class="artwork-title">
                    <h1>{art.title || 'Untitled'}</h1>
                    <Show when={art.user}>
                      <div class="artwork-author">
                        <Show when={art.user!.pfpUrl}>
                          <img
                            src={art.user!.pfpUrl!}
                            alt={art.user!.displayName || art.user!.username || ''}
                            class="author-pfp"
                          />
                        </Show>
                        <span>
                          by {art.user!.displayName || art.user!.username || `@${art.user!.fid}`}
                        </span>
                      </div>
                    </Show>
                  </div>
                  <div class="artwork-stats">
                    <span>{art.views} views</span>
                  </div>
                </header>

                <div class="artwork-canvas-container" ref={canvasContainer} />

                <footer class="artwork-footer">
                  <button onClick={() => navigate('/create')} class="create-button">
                    Create Your Own
                  </button>
                </footer>
              </div>
            );
          }}
        </Show>
      </Show>
    </div>
  );
}
