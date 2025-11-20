// API Types for WheelGen Farcaster Mini-App

import type { SerializedArtwork } from '../store/saveSlots';

// User types
export interface User {
  fid: number;
  username: string | null;
  displayName: string | null;
  pfpUrl: string | null;
  bio: string | null;
  createdAt: string;
  updatedAt: string;
}

// Artwork types
export interface Artwork {
  id: string;
  userFid: number;
  title: string | null;
  data: SerializedArtwork;
  thumbnailDataUrl: string;
  published: boolean;
  publishedAt: string | null;
  views: number;
  createdAt: string;
  updatedAt: string;
  user?: User; // Optional populated user data
}

// API Request/Response types

export interface SaveArtworkRequest {
  title?: string;
  data: SerializedArtwork;
  thumbnailDataUrl: string;
}

export interface SaveArtworkResponse {
  success: boolean;
  artwork?: Artwork;
  error?: string;
}

export interface ListArtworksQuery {
  userFid?: number;
  published?: boolean;
  limit?: number;
  offset?: number;
}

export interface ListArtworksResponse {
  success: boolean;
  artworks?: Artwork[];
  total?: number;
  error?: string;
}

export interface GetArtworkResponse {
  success: boolean;
  artwork?: Artwork;
  error?: string;
}

export interface PublishArtworkRequest {
  id: string;
}

export interface PublishArtworkResponse {
  success: boolean;
  artwork?: Artwork;
  error?: string;
}

export interface DeleteArtworkRequest {
  id: string;
}

export interface DeleteArtworkResponse {
  success: boolean;
  error?: string;
}

// Farcaster context from SDK
export interface FarcasterContext {
  user: {
    fid: number;
    username?: string;
    displayName?: string;
    pfpUrl?: string;
  };
  client: {
    clientFid: number;
    added: boolean;
  };
}
