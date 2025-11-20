// Server-side endpoint to serve artwork page with embed meta tags
// This is used when sharing artwork URLs on Farcaster
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../../db/client';
import type { Artwork } from '../../../src/types/api';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).send('Invalid artwork ID');
  }

  try {
    // Get artwork
    const result = await query<Artwork & { username: string; display_name: string }>(
      `SELECT
        a.*,
        u.username,
        u.display_name
      FROM artworks a
      LEFT JOIN users u ON a.user_fid = u.fid
      WHERE a.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).send('Artwork not found');
    }

    const artwork = result.rows[0];

    // Get base URL
    const protocol = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers.host;
    const baseUrl = `${protocol}://${host}`;

    // Generate embed metadata
    const metadata = {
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

    const metadataString = JSON.stringify(metadata).replace(/"/g, '&quot;');

    // Generate HTML with embed meta tags
    const html = `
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
  <meta property="og:description" content="Created by ${artwork.display_name || artwork.username || 'Anonymous'} on WheelGen">
  <meta property="og:image" content="${artwork.thumbnailDataUrl}">
  <meta property="og:url" content="${baseUrl}/art/${artwork.id}">
  <meta property="og:type" content="website">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${artwork.title || 'WheelGen Artwork'}">
  <meta name="twitter:description" content="Created by ${artwork.display_name || artwork.username || 'Anonymous'} on WheelGen">
  <meta name="twitter:image" content="${artwork.thumbnailDataUrl}">

  <script>
    // Redirect to main app after a short delay (allows meta tags to be read by crawlers)
    setTimeout(() => {
      window.location.href = '${baseUrl}/art/${artwork.id}';
    }, 100);
  </script>
</head>
<body>
  <p>Loading artwork...</p>
</body>
</html>
    `.trim();

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(html);
  } catch (error) {
    console.error('Error generating embed page:', error);
    return res.status(500).send('Internal server error');
  }
}
