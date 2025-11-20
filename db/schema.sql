-- WheelGen Farcaster Mini-App Database Schema

-- Users table (Farcaster users)
CREATE TABLE IF NOT EXISTS users (
  fid BIGINT PRIMARY KEY,
  username VARCHAR(255),
  display_name VARCHAR(255),
  pfp_url TEXT,
  bio TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Artworks table
CREATE TABLE IF NOT EXISTS artworks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_fid BIGINT NOT NULL REFERENCES users(fid) ON DELETE CASCADE,
  title VARCHAR(255),
  data JSONB NOT NULL, -- Serialized artwork state (rings, palette, etc.)
  thumbnail_data_url TEXT NOT NULL, -- Base64 thumbnail
  published BOOLEAN DEFAULT FALSE,
  published_at TIMESTAMP,
  views INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_artworks_user_fid ON artworks(user_fid);
CREATE INDEX IF NOT EXISTS idx_artworks_published ON artworks(published, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_artworks_created_at ON artworks(created_at DESC);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_artworks_updated_at BEFORE UPDATE ON artworks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
