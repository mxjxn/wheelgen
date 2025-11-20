// API endpoint to delete an artwork
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db/client';
import type { DeleteArtworkResponse } from '../../src/types/api';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse<DeleteArtworkResponse>
) {
  // Only allow DELETE
  if (req.method !== 'DELETE') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { id } = req.query;
    const userFid = req.headers['x-farcaster-fid'];

    if (!userFid) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    if (!id || typeof id !== 'string') {
      return res.status(400).json({ success: false, error: 'Invalid artwork ID' });
    }

    // Delete artwork (only if owned by user)
    const result = await query(
      'DELETE FROM artworks WHERE id = $1 AND user_fid = $2 RETURNING id',
      [id, userFid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Artwork not found or unauthorized',
      });
    }

    return res.status(200).json({
      success: true,
    });
  } catch (error) {
    console.error('Error deleting artwork:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete artwork',
    });
  }
}
