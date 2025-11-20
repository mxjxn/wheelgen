// API endpoint to get a specific artwork by ID
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db/client';
import type { GetArtworkResponse, Artwork } from '../../src/types/api';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse<GetArtworkResponse>
) {
  // Only allow GET
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { id } = req.query;

    if (!id || typeof id !== 'string') {
      return res.status(400).json({ success: false, error: 'Invalid artwork ID' });
    }

    // Get artwork with user info
    const result = await query<Artwork & { username: string; display_name: string; pfp_url: string; bio: string }>(
      `SELECT
        a.*,
        u.username,
        u.display_name,
        u.pfp_url,
        u.bio
      FROM artworks a
      LEFT JOIN users u ON a.user_fid = u.fid
      WHERE a.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Artwork not found' });
    }

    const row = result.rows[0];

    // Increment view count
    await query(
      'UPDATE artworks SET views = views + 1 WHERE id = $1',
      [id]
    );

    const artwork: Artwork = {
      id: row.id,
      userFid: row.userFid,
      title: row.title,
      data: row.data,
      thumbnailDataUrl: row.thumbnailDataUrl,
      published: row.published,
      publishedAt: row.publishedAt,
      views: row.views + 1, // Include the incremented view
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      user: {
        fid: row.userFid,
        username: row.username,
        displayName: row.display_name,
        pfpUrl: row.pfp_url,
        bio: row.bio,
        createdAt: '',
        updatedAt: '',
      },
    };

    return res.status(200).json({
      success: true,
      artwork,
    });
  } catch (error) {
    console.error('Error getting artwork:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to get artwork',
    });
  }
}
