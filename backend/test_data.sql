-- Test data for Kiosk CMS
-- Run after database_schema.sql
\c kiosk_db
-- Create a test admin user
-- Password: 'admin123' (hashed with bcrypt)
INSERT INTO users (first_name, last_name, email, password_hash) VALUES
('Admin', 'User', 'admin@test.com', '$2b$12$XkJqUelF1Hgf6EQ1rzDxYOyE6NtZsvwr1ve8cBOH.hdGg8DXcPjGy');

-- Create test kiosks
INSERT INTO kiosks (kiosk_location, is_active) VALUES
('Main Lobby', TRUE),
('Conference Room A', TRUE),
('Reception Area', TRUE);

-- Add sample media items for Kiosk 1 (using stock images and short video)
INSERT INTO media_items (kiosk_id, format, item_url, "order", display_time) VALUES
(1, 'image', 'https://picsum.photos/id/1015/1920/1080', 1, 5),
(1, 'image', 'https://picsum.photos/id/1018/1920/1080', 2, 5),
(1, 'video', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', 3, 0);

-- Add sample media items for Kiosk 2 (using stock images)
INSERT INTO media_items (kiosk_id, format, item_url, "order", display_time) VALUES
(2, 'image', 'https://picsum.photos/id/1025/1920/1080', 1, 7),
(2, 'image', 'https://picsum.photos/id/1043/1920/1080', 2, 7);

-- Add a test announcement
INSERT INTO announcements (kiosk_id, title, announcement_text, is_active, expires_at) VALUES
(1, 'Welcome!', 'Welcome to our facility. Please check in at the reception desk.', TRUE, NOW() + INTERVAL '24 hours');

-- Add sample avatar session
INSERT INTO avatar_sessions (kiosk_id, token) VALUES
(1, 'test-session-token-123');

-- Add sample avatar messages
INSERT INTO avatar_messages (session_id, sender, message_text) VALUES
(1, 'user', 'Hello, can you help me?'),
(1, 'avatar', 'Of course! How can I assist you today?'),
(1, 'user', 'Where is the cafeteria?'),
(1, 'avatar', 'The cafeteria is located on the second floor, next to the elevator.');

-- Add sample sensor readings
INSERT INTO sensor_readings (kiosk_id, temperature, humidity, pressure, air_quality, current, voltage) VALUES
(1, 22.5, 45.3, 1013.25, 85.2, 0.5, 220.0),
(1, 22.7, 44.8, 1013.30, 86.1, 0.52, 219.5),
(2, 21.9, 48.2, 1012.98, 82.5, 0.48, 220.2);