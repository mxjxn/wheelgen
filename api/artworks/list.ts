// API endpoint to list artworks (gallery or user's artworks)
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db/client';
import type { ListArtworksResponse, Artwork } from '../../src/types/api';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse<ListArtworksResponse>
) {
  // Only allow GET
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { userFid, published, limit = '20', offset = '0' } = req.query;

    let queryText = `
      SELECT
        a.*,
        u.username,
        u.display_name,
        u.pfp_url
      FROM artworks a
      LEFT JOIN users u ON a.user_fid = u.fid
      WHERE 1=1
    `;
    const queryParams: any[] = [];
    let paramIndex = 1;

    // Filter by user FID if provided
    if (userFid) {
      queryText += ` AND a.user_fid = $${paramIndex}`;
      queryParams.push(parseInt(userFid as string));
      paramIndex++;
    }

    // Filter by published status if provided
    if (published !== undefined) {
      queryText += ` AND a.published = $${paramIndex}`;
      queryParams.push(published === 'true');
      paramIndex++;
    }

    // Order by published_at (for gallery) or created_at (for user's artworks)
    if (published === 'true') {
      queryText += ' ORDER BY a.published_at DESC NULLS LAST, a.created_at DESC';
    } else {
      queryText += ' ORDER BY a.created_at DESC';
    }

    // Add pagination
    queryText += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(parseInt(limit as string), parseInt(offset as string));

    const result = await query<Artwork & { username: string; display_name: string; pfp_url: string }>(
      queryText,
      queryParams
    );

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM artworks WHERE 1=1';
    const countParams: any[] = [];
    let countParamIndex = 1;

    if (userFid) {
      countQuery += ` AND user_fid = $${countParamIndex}`;
      countParams.push(parseInt(userFid as string));
      countParamIndex++;
    }

    if (published !== undefined) {
      countQuery += ` AND published = $${countParamIndex}`;
      countParams.push(published === 'true');
    }

    const countResult = await query<{ total: string }>(countQuery, countParams);
    const total = parseInt(countResult.rows[0]?.total || '0');

    // Format response
    const artworks: Artwork[] = result.rows.map(row => ({
      id: row.id,
      userFid: row.userFid,
      title: row.title,
      data: row.data,
      thumbnailDataUrl: row.thumbnailDataUrl,
      published: row.published,
      publishedAt: row.publishedAt,
      views: row.views,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      user: {
        fid: row.userFid,
        username: row.username,
        displayName: row.display_name,
        pfpUrl: row.pfp_url,
        bio: null,
        createdAt: '',
        updatedAt: '',
      },
    }));

    return res.status(200).json({
      success: true,
      artworks,
      total,
    });
  } catch (error) {
    console.error('Error listing artworks:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to list artworks',
    });
  }
}
