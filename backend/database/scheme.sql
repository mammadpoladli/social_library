-- ============================================
-- KULLANICI YÖNETİMİ
-- ============================================

-- Kullanıcılar tablosu
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(255),
    bio TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Şifre sıfırlama token'ları
CREATE TABLE password_reset_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- İÇERİK YÖNETİMİ (Filmler ve Kitaplar)
-- ============================================

-- İçerikler tablosu (Film ve Kitap meta verileri)
CREATE TABLE contents (
    id SERIAL PRIMARY KEY,
    external_id VARCHAR(100) NOT NULL, -- TMDb ID veya Google Books ID
    type VARCHAR(10) NOT NULL CHECK (type IN ('film', 'kitap')),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    poster_url VARCHAR(500),
    year INTEGER,
    director VARCHAR(255), -- Filmler için
    author VARCHAR(255), -- Kitaplar için
    genres TEXT[], -- Array of genres
    duration INTEGER, -- Filmler için (dakika)
    pages INTEGER, -- Kitaplar için
    tmdb_id VARCHAR(50), -- TMDb ID (sadece filmler için)
    google_books_id VARCHAR(50), -- Google Books ID (sadece kitaplar için)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(external_id, type) -- Aynı external_id ve type kombinasyonu tekrar edemez
);

-- ============================================
-- PUANLAMA VE YORUMLAMA
-- ============================================

-- Puanlamalar tablosu
CREATE TABLE ratings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, content_id) -- Bir kullanıcı bir içeriğe sadece bir kez puan verebilir
);

-- Yorumlar tablosu
CREATE TABLE reviews (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    review_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- KÜTÜPHANE YÖNETİMİ
-- ============================================

-- Kullanıcı kütüphanesi (İzledim/İzlenecek/Okudum/Okunacak)
CREATE TABLE user_library (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('watched', 'to_watch', 'read', 'to_read')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, content_id, status) -- Aynı içerik aynı statüde tekrar eklenemez
);

-- Özel listeler
CREATE TABLE custom_lists (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Özel liste içerikleri
CREATE TABLE custom_list_items (
    id SERIAL PRIMARY KEY,
    list_id INTEGER NOT NULL REFERENCES custom_lists(id) ON DELETE CASCADE,
    content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(list_id, content_id) -- Aynı içerik aynı listede tekrar eklenemez
);

-- ============================================
-- SOSYAL ÖZELLİKLER
-- ============================================

-- Takip sistemi
CREATE TABLE follows (
    id SERIAL PRIMARY KEY,
    follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    following_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(follower_id, following_id), -- Aynı kullanıcı aynı kişiyi tekrar takip edemez
    CHECK (follower_id != following_id) -- Kullanıcı kendini takip edemez
);

-- Aktivite beğenileri (Puanlama ve yorumlara beğeni)
CREATE TABLE activity_likes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type VARCHAR(10) NOT NULL CHECK (activity_type IN ('rating', 'review')),
    activity_id INTEGER NOT NULL, -- rating.id veya review.id
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, activity_type, activity_id) -- Aynı aktiviteye tekrar beğeni yapılamaz
);

-- Aktivite yorumları (Puanlama ve yorumlara yapılan yorumlar)
CREATE TABLE activity_comments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type VARCHAR(10) NOT NULL CHECK (activity_type IN ('rating', 'review')),
    activity_id INTEGER NOT NULL, -- rating.id veya review.id
    comment_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- İNDEKSLER (Performans Optimizasyonu)
-- ============================================

-- Users tablosu indeksleri
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Password reset tokens indeksleri
CREATE INDEX idx_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_reset_tokens_expires ON password_reset_tokens(expires_at);

-- Contents tablosu indeksleri
CREATE INDEX idx_contents_type ON contents(type);
CREATE INDEX idx_contents_external_id ON contents(external_id);
CREATE INDEX idx_contents_tmdb_id ON contents(tmdb_id) WHERE tmdb_id IS NOT NULL;
CREATE INDEX idx_contents_google_books_id ON contents(google_books_id) WHERE google_books_id IS NOT NULL;
CREATE INDEX idx_contents_year ON contents(year);

-- Ratings tablosu indeksleri
CREATE INDEX idx_ratings_user_id ON ratings(user_id);
CREATE INDEX idx_ratings_content_id ON ratings(content_id);
CREATE INDEX idx_ratings_user_content ON ratings(user_id, content_id);

-- Reviews tablosu indeksleri
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_content_id ON reviews(content_id);
CREATE INDEX idx_reviews_created_at ON reviews(created_at DESC);

-- User library indeksleri
CREATE INDEX idx_user_library_user_id ON user_library(user_id);
CREATE INDEX idx_user_library_content_id ON user_library(content_id);
CREATE INDEX idx_user_library_status ON user_library(status);
CREATE INDEX idx_user_library_user_status ON user_library(user_id, status);

-- Custom lists indeksleri
CREATE INDEX idx_custom_lists_user_id ON custom_lists(user_id);

-- Custom list items indeksleri
CREATE INDEX idx_custom_list_items_list_id ON custom_list_items(list_id);
CREATE INDEX idx_custom_list_items_content_id ON custom_list_items(content_id);

-- Follows indeksleri
CREATE INDEX idx_follows_follower_id ON follows(follower_id);
CREATE INDEX idx_follows_following_id ON follows(following_id);

-- Activity likes indeksleri
CREATE INDEX idx_activity_likes_user_id ON activity_likes(user_id);
CREATE INDEX idx_activity_likes_activity ON activity_likes(activity_type, activity_id);

-- Activity comments indeksleri
CREATE INDEX idx_activity_comments_user_id ON activity_comments(user_id);
CREATE INDEX idx_activity_comments_activity ON activity_comments(activity_type, activity_id);
CREATE INDEX idx_activity_comments_created_at ON activity_comments(created_at DESC);

-- ============================================
-- TRIGGER'LAR (Otomatik Güncellemeler)
-- ============================================

-- updated_at otomatik güncelleme fonksiyonu
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Users tablosu için trigger
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Contents tablosu için trigger
CREATE TRIGGER update_contents_updated_at BEFORE UPDATE ON contents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Ratings tablosu için trigger
CREATE TRIGGER update_ratings_updated_at BEFORE UPDATE ON ratings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Reviews tablosu için trigger
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Custom lists tablosu için trigger
CREATE TRIGGER update_custom_lists_updated_at BEFORE UPDATE ON custom_lists
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Activity comments tablosu için trigger
CREATE TRIGGER update_activity_comments_updated_at BEFORE UPDATE ON activity_comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();