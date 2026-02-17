// Gallery view - browse community artworks
import { createSignal, createResource, For, Show } from 'solid-js';
import { artworkAPI } from '../services/apiClient';
import { navigate } from '../components/Router';
import type { Artwork } from '../types/api';
import './Gallery.css';

export function Gallery() {
  const [offset, setOffset] = createSignal(0);
  const limit = 20;

  const [artworks] = createResource(
    () => ({ offset: offset(), limit }),
    async ({ offset, limit }) => {
      const response = await artworkAPI.list({
        published: true,
        limit,
        offset,
      });
      return response;
    }
  );

  const handleLoadMore = () => {
    setOffset(prev => prev + limit);
  };

  const handleArtworkClick = (id: string) => {
    navigate(`/art/${id}`);
  };

  return (
    <div class="gallery-container">
      <header class="gallery-header">
        <h1>WheelGen Gallery</h1>
        <p>Discover artworks created by the community</p>
        <button onClick={() => navigate('/create')}>Create Your Own</button>
      </header>

      <Show
        when={!artworks.loading}
        fallback={<div class="loading">Loading artworks...</div>}
      >
        <Show
          when={artworks()?.success && artworks()!.artworks!.length > 0}
          fallback={
            <div class="empty-state">
              <p>No artworks published yet.</p>
              <p>Be the first to create and share!</p>
              <button onClick={() => navigate('/create')}>Create Now</button>
            </div>
          }
        >
          <div class="gallery-grid">
            <For each={artworks()!.artworks}>
              {(artwork: Artwork) => (
                <div
                  class="gallery-item"
                  onClick={() => handleArtworkClick(artwork.id)}
                >
                  <div class="artwork-thumbnail">
                    <img
                      src={artwork.thumbnailDataUrl}
                      alt={artwork.title || 'Untitled'}
                    />
                  </div>
                  <div class="artwork-info">
                    <h3>{artwork.title || 'Untitled'}</h3>
                    <div class="artwork-meta">
                      <Show when={artwork.user}>
                        <div class="user-info">
                          <Show when={artwork.user!.pfpUrl}>
                            <img
                              src={artwork.user!.pfpUrl!}
                              alt={artwork.user!.displayName || artwork.user!.username || ''}
                              class="user-pfp"
                            />
                          </Show>
                          <span class="user-name">
                            {artwork.user!.displayName || artwork.user!.username || `@${artwork.user!.fid}`}
                          </span>
                        </div>
                      </Show>
                      <span class="views">{artwork.views} views</span>
                    </div>
                  </div>
                </div>
              )}
            </For>
          </div>

          <Show when={artworks()!.total! > offset() + limit}>
            <div class="load-more">
              <button onClick={handleLoadMore}>Load More</button>
            </div>
          </Show>
        </Show>
      </Show>
    </div>
  );
}
