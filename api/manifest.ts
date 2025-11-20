// Farcaster Mini-App Manifest
// Served at /.well-known/farcaster.json
import type { VercelRequest, VercelResponse } from '@vercel/node';

interface FarcasterManifest {
  accountAssociation: {
    header: string;
    payload: string;
    signature: string;
  };
  frame: {
    version: string;
    name: string;
    iconUrl: string;
    homeUrl: string;
    imageUrl: string;
    buttonTitle: string;
    splashImageUrl: string;
    splashBackgroundColor: string;
    webhookUrl?: string;
  };
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // Get base URL from request
  const protocol = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers.host;
  const baseUrl = `${protocol}://${host}`;

  // TODO: Replace these with actual signature values
  // Generate these using Farcaster's account association tools
  const manifest: FarcasterManifest = {
    accountAssociation: {
      header: process.env.FARCASTER_HEADER || 'TODO',
      payload: process.env.FARCASTER_PAYLOAD || 'TODO',
      signature: process.env.FARCASTER_SIGNATURE || 'TODO',
    },
    frame: {
      version: '1',
      name: 'WheelGen',
      iconUrl: `${baseUrl}/icon.png`,
      homeUrl: `${baseUrl}/create`,
      imageUrl: `${baseUrl}/preview.png`,
      buttonTitle: 'Create Art',
      splashImageUrl: `${baseUrl}/splash.png`,
      splashBackgroundColor: '#000000',
    },
  };

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=3600');

  return res.status(200).json(manifest);
}
