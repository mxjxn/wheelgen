/**
 * Pinata types for API integration.
 * Actual upload is performed server-side (Next.js API route) - API key must stay server-side.
 */

export interface PinataUploadResponse {
  metadataCid: string;
  htmlCid: string;
  imageCid: string;
  metadataUrl: string;
  htmlUrl: string;
  imageUrl: string;
}

export interface PinataUploadRequest {
  metadata: Record<string, unknown>;
  html: string;
  previewImage: string; // base64 encoded PNG or JPEG
}
