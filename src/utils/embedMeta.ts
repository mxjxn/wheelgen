// Utility to generate and inject Farcaster embed meta tags
import type { Artwork } from '../types/api';

export interface EmbedMetadata {
  version: string;
  imageUrl: string;
  button: {
    title: string;
    action: {
      type: string;
      url: string;
    };
  };
}

export function generateEmbedMetadata(artwork: Artwork, baseUrl: string): EmbedMetadata {
  return {
    version: '1',
    imageUrl: artwork.thumbnailDataUrl,
    button: {
      title: 'Create Your Own',
      action: {
        type: 'launch_frame',
        url: `${baseUrl}/create`,
      },
    },
  };
}

export function injectEmbedMetaTags(artwork: Artwork, baseUrl: string) {
  const metadata = generateEmbedMetadata(artwork, baseUrl);
  const metadataString = JSON.stringify(metadata);

  // Remove existing embed meta tags
  const existingTags = document.querySelectorAll('meta[name="fc:miniapp"], meta[name="fc:frame"]');
  existingTags.forEach(tag => tag.remove());

  // Create and inject new meta tags
  const miniappTag = document.createElement('meta');
  miniappTag.setAttribute('name', 'fc:miniapp');
  miniappTag.setAttribute('content', metadataString);
  document.head.appendChild(miniappTag);

  // Add fc:frame for backward compatibility
  const frameTag = document.createElement('meta');
  frameTag.setAttribute('name', 'fc:frame');
  frameTag.setAttribute('content', metadataString);
  document.head.appendChild(frameTag);

  // Update Open Graph tags for better sharing
  updateOpenGraphTags(artwork, baseUrl);
}

function updateOpenGraphTags(artwork: Artwork, baseUrl: string) {
  const tags = [
    { property: 'og:title', content: artwork.title || 'WheelGen Artwork' },
    { property: 'og:description', content: `Created by ${artwork.user?.displayName || artwork.user?.username || 'Anonymous'} on WheelGen` },
    { property: 'og:image', content: artwork.thumbnailDataUrl },
    { property: 'og:url', content: `${baseUrl}/art/${artwork.id}` },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: artwork.title || 'WheelGen Artwork' },
    { name: 'twitter:description', content: `Created by ${artwork.user?.displayName || artwork.user?.username || 'Anonymous'} on WheelGen` },
    { name: 'twitter:image', content: artwork.thumbnailDataUrl },
  ];

  tags.forEach(({ property, name, content }) => {
    // Remove existing tag
    const selector = property ? `meta[property="${property}"]` : `meta[name="${name}"]`;
    const existing = document.querySelector(selector);
    if (existing) {
      existing.remove();
    }

    // Create new tag
    const meta = document.createElement('meta');
    if (property) {
      meta.setAttribute('property', property);
    } else if (name) {
      meta.setAttribute('name', name);
    }
    meta.setAttribute('content', content);
    document.head.appendChild(meta);
  });
}

// Generate server-side HTML with embed meta tags
export function generateEmbedHTML(artwork: Artwork, baseUrl: string): string {
  const metadata = generateEmbedMetadata(artwork, baseUrl);
  const metadataString = JSON.stringify(metadata).replace(/"/g, '&quot;');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${artwork.title || 'WheelGen Artwork'}</title>

  <!-- Farcaster Mini-App Embed -->
  <meta name="fc:miniapp" content="${metadataString}">
  <meta name="fc:frame" content="${metadataString}">

  <!-- Open Graph -->
  <meta property="og:title" content="${artwork.title || 'WheelGen Artwork'}">
  <meta property="og:description" content="Created by ${artwork.user?.displayName || artwork.user?.username || 'Anonymous'} on WheelGen">
  <meta property="og:image" content="${artwork.thumbnailDataUrl}">
  <meta property="og:url" content="${baseUrl}/art/${artwork.id}">
  <meta property="og:type" content="website">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${artwork.title || 'WheelGen Artwork'}">
  <meta name="twitter:description" content="Created by ${artwork.user?.displayName || artwork.user?.username || 'Anonymous'} on WheelGen">
  <meta name="twitter:image" content="${artwork.thumbnailDataUrl}">

  <script>
    // Redirect to main app after meta tags are read
    window.location.href = '${baseUrl}/art/${artwork.id}';
  </script>
</head>
<body>
  <p>Redirecting to artwork...</p>
</body>
</html>
  `.trim();
}
