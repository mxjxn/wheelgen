// Publish Tab - Save and publish artworks to the gallery
import { createSignal, Show } from 'solid-js';
import { useFarcaster } from '../context/FarcasterContext';
import { artworkAPI } from '../services/apiClient';
import { serializeArtwork } from '../store/saveSlots';
import type p5 from 'p5';

interface PublishTabProps {
  getP: () => p5 | null;
  requestRedraw: () => void;
}

export function PublishTab(props: PublishTabProps) {
  const farcaster = useFarcaster();
  const [title, setTitle] = createSignal('');
  const [saving, setSaving] = createSignal(false);
  const [publishing, setPublishing] = createSignal(false);
  const [savedArtworkId, setSavedArtworkId] = createSignal<string | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [success, setSuccess] = createSignal<string | null>(null);

  const handleSave = async () => {
    const p = props.getP();
    if (!p) {
      setError('Canvas not ready');
      return;
    }

    if (!farcaster.context) {
      setError('Not authenticated with Farcaster');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      // Serialize current artwork
      const data = serializeArtwork(p);

      // Generate thumbnail (512x512)
      const canvas = (p as any).canvas as HTMLCanvasElement;
      const thumbnail = canvas.toDataURL('image/png');

      // Save to backend
      const response = await artworkAPI.save({
        title: title() || undefined,
        data,
        thumbnailDataUrl: thumbnail,
      });

      if (response.success && response.artwork) {
        setSavedArtworkId(response.artwork.id);
        setSuccess('Artwork saved successfully!');
      } else {
        setError(response.error || 'Failed to save artwork');
      }
    } catch (err) {
      console.error('Error saving artwork:', err);
      setError(err instanceof Error ? err.message : 'Failed to save artwork');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    const artworkId = savedArtworkId();
    if (!artworkId) {
      setError('Please save your artwork first');
      return;
    }

    setPublishing(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await artworkAPI.publish(artworkId);

      if (response.success) {
        setSuccess('Artwork published to gallery! You can now share it on Farcaster.');

        // Generate shareable URL
        const shareUrl = `${window.location.origin}/art/${artworkId}`;

        // Copy to clipboard
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(shareUrl);
          setSuccess('Artwork published! Share URL copied to clipboard.');
        }
      } else {
        setError(response.error || 'Failed to publish artwork');
      }
    } catch (err) {
      console.error('Error publishing artwork:', err);
      setError(err instanceof Error ? err.message : 'Failed to publish artwork');
    } finally {
      setPublishing(false);
    }
  };

  const handleNewArtwork = () => {
    setTitle('');
    setSavedArtworkId(null);
    setError(null);
    setSuccess(null);
  };

  return (
    <div class="publish-tab">
      <div class="publish-section">
        <h3>Publish Your Artwork</h3>
        <p>Save your creation and share it with the Farcaster community</p>

        <div class="form-group">
          <label for="artwork-title">Title (optional)</label>
          <input
            id="artwork-title"
            type="text"
            value={title()}
            onInput={(e) => setTitle(e.currentTarget.value)}
            placeholder="Give your artwork a name"
            disabled={saving() || publishing()}
          />
        </div>

        <div class="button-group">
          <button
            onClick={handleSave}
            disabled={saving() || publishing()}
            class="save-button"
          >
            {saving() ? 'Saving...' : savedArtworkId() ? 'Update Artwork' : 'Save Artwork'}
          </button>

          <Show when={savedArtworkId()}>
            <button
              onClick={handlePublish}
              disabled={saving() || publishing()}
              class="publish-button"
            >
              {publishing() ? 'Publishing...' : 'Publish to Gallery'}
            </button>
          </Show>
        </div>

        <Show when={error()}>
          <div class="message error-message">
            {error()}
          </div>
        </Show>

        <Show when={success()}>
          <div class="message success-message">
            {success()}
            <Show when={savedArtworkId()}>
              <div class="share-url">
                <code>{window.location.origin}/art/{savedArtworkId()}</code>
              </div>
            </Show>
          </div>
        </Show>

        <Show when={savedArtworkId() && success()}>
          <div class="button-group">
            <button onClick={handleNewArtwork} class="new-artwork-button">
              Create New Artwork
            </button>
          </div>
        </Show>

        <div class="info-box">
          <h4>About Publishing</h4>
          <ul>
            <li><strong>Save:</strong> Stores your artwork to your account</li>
            <li><strong>Publish:</strong> Makes it visible in the gallery and shareable on Farcaster</li>
            <li><strong>Share:</strong> After publishing, share the URL in your Farcaster feed as a mini-app embed</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
