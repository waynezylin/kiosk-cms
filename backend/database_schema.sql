-- Kiosk CMS Database Schema
-- PostgreSQL Database
DROP DATABASE kiosk_db;
CREATE DATABASE kiosk_db;

\c kiosk_db;

-- Admin users for CMS
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- User session management
CREATE TABLE user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Kiosk instances
CREATE TABLE kiosks (
    id SERIAL PRIMARY KEY,
    kiosk_location VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Media items for kiosks
CREATE TABLE media_items (
    id SERIAL PRIMARY KEY,
    kiosk_id INTEGER NOT NULL,
    format VARCHAR(50) NOT NULL,  -- 'image' or 'video'
    item_url VARCHAR(500) NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    display_time INTEGER NOT NULL DEFAULT 5,  -- seconds for images
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    FOREIGN KEY (kiosk_id) REFERENCES kiosks(id) ON DELETE CASCADE
);

-- Live announcements
CREATE TABLE announcements (
    id SERIAL PRIMARY KEY,
    kiosk_id INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    announcement_text TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    FOREIGN KEY (kiosk_id) REFERENCES kiosks(id) ON DELETE CASCADE
);

-- Avatar conversation sessions
CREATE TABLE avatar_sessions (
    id SERIAL PRIMARY KEY,
    kiosk_id INTEGER NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMP,
    token VARCHAR(255) NOT NULL,
    FOREIGN KEY (kiosk_id) REFERENCES kiosks(id) ON DELETE CASCADE
);

-- Avatar conversation messages
CREATE TABLE avatar_messages (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL,
    sender VARCHAR(50) NOT NULL,  -- 'user' or 'avatar'
    message_text TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    FOREIGN KEY (session_id) REFERENCES avatar_sessions(id) ON DELETE CASCADE
);

-- Sensor readings (bonus feature)
CREATE TABLE sensor_readings (
    id SERIAL PRIMARY KEY,
    kiosk_id INTEGER NOT NULL,
    recorded_at TIMESTAMP NOT NULL DEFAULT NOW(),
    temperature DECIMAL(10,2),
    humidity DECIMAL(10,2),
    pressure DECIMAL(10,2),
    air_quality DECIMAL(10,2),
    current DECIMAL(10,2),
    voltage DECIMAL(10,2),
    FOREIGN KEY (kiosk_id) REFERENCES kiosks(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_user_sessions_token ON user_sessions(token);
CREATE INDEX idx_user_sessions_expires ON user_sessions(expires_at);
CREATE INDEX idx_media_items_kiosk ON media_items(kiosk_id);
CREATE INDEX idx_announcements_kiosk ON announcements(kiosk_id);
CREATE INDEX idx_announcements_active ON announcements(is_active, expires_at);
CREATE INDEX idx_avatar_sessions_kiosk ON avatar_sessions(kiosk_id);
CREATE INDEX idx_avatar_messages_session ON avatar_messages(session_id);
CREATE INDEX idx_sensor_readings_kiosk ON sensor_readings(kiosk_id, recorded_at DESC);