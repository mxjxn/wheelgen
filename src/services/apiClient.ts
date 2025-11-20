// API Client for WheelGen backend
import { getAuthToken } from '../context/FarcasterContext';
import type {
  SaveArtworkRequest,
  SaveArtworkResponse,
  ListArtworksQuery,
  ListArtworksResponse,
  GetArtworkResponse,
  PublishArtworkResponse,
  DeleteArtworkResponse,
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE || '';

// Helper to make authenticated requests
async function fetchWithAuth(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getAuthToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Add auth token if available
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });
}

export const artworkAPI = {
  // Save an artwork
  async save(data: SaveArtworkRequest): Promise<SaveArtworkResponse> {
    const response = await fetchWithAuth('/api/artworks/save', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Failed to save artwork: ${response.statusText}`);
    }

    return response.json();
  },

  // List artworks (gallery or user's artworks)
  async list(query: ListArtworksQuery = {}): Promise<ListArtworksResponse> {
    const params = new URLSearchParams();

    if (query.userFid !== undefined) {
      params.set('userFid', query.userFid.toString());
    }
    if (query.published !== undefined) {
      params.set('published', query.published.toString());
    }
    if (query.limit !== undefined) {
      params.set('limit', query.limit.toString());
    }
    if (query.offset !== undefined) {
      params.set('offset', query.offset.toString());
    }

    const response = await fetchWithAuth(
      `/api/artworks/list?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error(`Failed to list artworks: ${response.statusText}`);
    }

    return response.json();
  },

  // Get a specific artwork
  async get(id: string): Promise<GetArtworkResponse> {
    const response = await fetchWithAuth(`/api/artworks/${id}`);

    if (!response.ok) {
      throw new Error(`Failed to get artwork: ${response.statusText}`);
    }

    return response.json();
  },

  // Publish an artwork
  async publish(id: string): Promise<PublishArtworkResponse> {
    const response = await fetchWithAuth('/api/artworks/publish', {
      method: 'POST',
      body: JSON.stringify({ id }),
    });

    if (!response.ok) {
      throw new Error(`Failed to publish artwork: ${response.statusText}`);
    }

    return response.json();
  },

  // Delete an artwork
  async delete(id: string): Promise<DeleteArtworkResponse> {
    const response = await fetchWithAuth(`/api/artworks/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete artwork: ${response.statusText}`);
    }

    return response.json();
  },
};
