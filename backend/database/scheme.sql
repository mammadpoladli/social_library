
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS activity_comments CASCADE;
DROP TABLE IF EXISTS activity_likes CASCADE;
DROP TABLE IF EXISTS follows CASCADE;
DROP TABLE IF EXISTS custom_list_items CASCADE;
DROP TABLE IF EXISTS custom_lists CASCADE;
DROP TABLE IF EXISTS user_library CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS ratings CASCADE;
DROP TABLE IF EXISTS password_reset_tokens CASCADE;
DROP TABLE IF EXISTS contents CASCADE;
DROP TABLE IF EXISTS users CASCADE;


DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;



CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;



CREATE TABLE users (
                       id SERIAL PRIMARY KEY,
                       username VARCHAR(50) NOT NULL UNIQUE,
                       email VARCHAR(100) NOT NULL UNIQUE,
                       password_hash VARCHAR(255) NOT NULL,
                       avatar_url VARCHAR(255),
                       bio TEXT,
                       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                       updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE password_reset_tokens (
                                       id SERIAL PRIMARY KEY,
                                       user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                                       token VARCHAR(255) NOT NULL UNIQUE,
                                       expires_at TIMESTAMP NOT NULL,
                                       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);



CREATE TABLE contents (
                          id SERIAL PRIMARY KEY,
                          external_id VARCHAR(100) NOT NULL,
                          type VARCHAR(10) NOT NULL CHECK (type IN ('film', 'kitap')),
                          title VARCHAR(255) NOT NULL,
                          description TEXT,
                          poster_url VARCHAR(500),
                          year INTEGER,
                          director VARCHAR(255),
                          author VARCHAR(255),
                          genres TEXT[],
                          duration INTEGER,
                          pages INTEGER,
                          tmdb_id VARCHAR(50),
                          google_books_id VARCHAR(50),
                          rating NUMERIC(3,1),
                          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                          UNIQUE(external_id, type)
);



CREATE TABLE ratings (
                         id SERIAL PRIMARY KEY,
                         user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                         content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
                         rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 10),
                         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                         updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                         UNIQUE(user_id, content_id)
);

CREATE TABLE reviews (
                         id SERIAL PRIMARY KEY,
                         user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                         content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
                         review_text TEXT NOT NULL,
                         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                         updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                         parent_id INTEGER REFERENCES reviews(id) ON DELETE CASCADE
);

CREATE TABLE user_library (
                              id SERIAL PRIMARY KEY,
                              user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                              content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
                              status VARCHAR(20) NOT NULL CHECK (status IN ('watched', 'to_watch', 'read', 'to_read')),
                              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                              UNIQUE(user_id, content_id, status)
);



CREATE TABLE custom_lists (
                              id SERIAL PRIMARY KEY,
                              user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                              name VARCHAR(255) NOT NULL,
                              description TEXT,
                              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE custom_list_items (
                                   id SERIAL PRIMARY KEY,
                                   list_id INTEGER NOT NULL REFERENCES custom_lists(id) ON DELETE CASCADE,
                                   content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
                                   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                   UNIQUE(list_id, content_id)
);

CREATE TABLE follows (
                         id SERIAL PRIMARY KEY,
                         follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                         following_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                         CONSTRAINT follows_check CHECK (follower_id <> following_id),
                         UNIQUE(follower_id, following_id)
);



CREATE TABLE activity_likes (
                                id SERIAL PRIMARY KEY,
                                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                                activity_type VARCHAR(10) NOT NULL CHECK (activity_type IN ('rating', 'review')),
                                activity_id INTEGER NOT NULL,
                                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                UNIQUE(user_id, activity_type, activity_id)
);

CREATE TABLE activity_comments (
                                   id SERIAL PRIMARY KEY,
                                   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                                   activity_type VARCHAR(10) NOT NULL CHECK (activity_type IN ('rating', 'review')),
                                   activity_id INTEGER NOT NULL,
                                   comment_text TEXT NOT NULL,
                                   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                   parent_id INTEGER REFERENCES activity_comments(id) ON DELETE CASCADE
);



CREATE TABLE notifications (
                               id SERIAL PRIMARY KEY,
                               user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                               actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                               type VARCHAR(20) NOT NULL CHECK (type IN ('like', 'comment', 'reply', 'follow')),
                               entity_id INTEGER NOT NULL,
                               entity_type VARCHAR(20) NOT NULL,
                               is_read BOOLEAN DEFAULT FALSE,
                               created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);


CREATE INDEX idx_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_reset_tokens_expires ON password_reset_tokens(expires_at);


CREATE INDEX idx_contents_external_id ON contents(external_id);
CREATE INDEX idx_contents_tmdb_id ON contents(tmdb_id) WHERE tmdb_id IS NOT NULL;
CREATE INDEX idx_contents_google_books_id ON contents(google_books_id) WHERE google_books_id IS NOT NULL;
CREATE INDEX idx_contents_type ON contents(type);
CREATE INDEX idx_contents_year ON contents(year);


CREATE INDEX idx_ratings_user_id ON ratings(user_id);
CREATE INDEX idx_ratings_content_id ON ratings(content_id);
CREATE INDEX idx_ratings_user_content ON ratings(user_id, content_id);


CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_content_id ON reviews(content_id);
CREATE INDEX idx_reviews_created_at ON reviews(created_at DESC);


CREATE INDEX idx_user_library_user_id ON user_library(user_id);
CREATE INDEX idx_user_library_content_id ON user_library(content_id);
CREATE INDEX idx_user_library_status ON user_library(status);
CREATE INDEX idx_user_library_user_status ON user_library(user_id, status);


CREATE INDEX idx_custom_lists_user_id ON custom_lists(user_id);
CREATE INDEX idx_custom_list_items_list_id ON custom_list_items(list_id);
CREATE INDEX idx_custom_list_items_content_id ON custom_list_items(content_id);


CREATE INDEX idx_follows_follower_id ON follows(follower_id);
CREATE INDEX idx_follows_following_id ON follows(following_id);


CREATE INDEX idx_activity_likes_user_id ON activity_likes(user_id);
CREATE INDEX idx_activity_likes_activity ON activity_likes(activity_type, activity_id);
CREATE INDEX idx_activity_comments_user_id ON activity_comments(user_id);
CREATE INDEX idx_activity_comments_activity ON activity_comments(activity_type, activity_id);
CREATE INDEX idx_activity_comments_created_at ON activity_comments(created_at DESC);


CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);



CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_contents_updated_at BEFORE UPDATE ON contents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ratings_updated_at BEFORE UPDATE ON ratings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_custom_lists_updated_at BEFORE UPDATE ON custom_lists FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_activity_comments_updated_at BEFORE UPDATE ON activity_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();