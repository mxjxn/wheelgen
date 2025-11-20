// API endpoint to publish an artwork (make it visible in gallery)
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db/client';
import type { PublishArtworkResponse, Artwork } from '../../src/types/api';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse<PublishArtworkResponse>
) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { id } = req.body;
    const userFid = req.headers['x-farcaster-fid'];

    if (!userFid) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    if (!id) {
      return res.status(400).json({ success: false, error: 'Missing artwork ID' });
    }

    // Update artwork to published (only if owned by user)
    const result = await query<Artwork>(
      `UPDATE artworks
       SET published = true, published_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_fid = $2
       RETURNING *`,
      [id, userFid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Artwork not found or unauthorized',
      });
    }

    const artwork = result.rows[0];

    return res.status(200).json({
      success: true,
      artwork: {
        id: artwork.id,
        userFid: artwork.userFid,
        title: artwork.title,
        data: artwork.data,
        thumbnailDataUrl: artwork.thumbnailDataUrl,
        published: artwork.published,
        publishedAt: artwork.publishedAt,
        views: artwork.views,
        createdAt: artwork.createdAt,
        updatedAt: artwork.updatedAt,
      },
    });
  } catch (error) {
    console.error('Error publishing artwork:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to publish artwork',
    });
  }
}
