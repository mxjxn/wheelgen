// API endpoint to save an artwork
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db/client';
import type { SaveArtworkRequest, SaveArtworkResponse, Artwork } from '../../src/types/api';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse<SaveArtworkResponse>
) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { title, data, thumbnailDataUrl } = req.body as SaveArtworkRequest;

    // Get user FID from header (set by Farcaster SDK via Quick Auth)
    const userFid = req.headers['x-farcaster-fid'];

    if (!userFid) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    if (!data || !thumbnailDataUrl) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // Ensure user exists in database
    const userResult = await query(
      `INSERT INTO users (fid) VALUES ($1)
       ON CONFLICT (fid) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
       RETURNING fid`,
      [userFid]
    );

    // Save artwork
    const artworkResult = await query<Artwork>(
      `INSERT INTO artworks (user_fid, title, data, thumbnail_data_url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userFid, title || null, JSON.stringify(data), thumbnailDataUrl]
    );

    const artwork = artworkResult.rows[0];

    return res.status(201).json({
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
    console.error('Error saving artwork:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to save artwork',
    });
  }
}
