from configparser import ConfigParser
from datetime import datetime
from typing import Optional, List, Tuple
import psycopg2
from psycopg2.extras import RealDictCursor

class Database:
    def __init__(self) -> None:
        self.parser = ConfigParser()
        self.parser.read('database.ini')
        db_host = self.parser['postgresql']['host']
        db_user = self.parser['postgresql']['user']
        db_name = self.parser['postgresql']['database']
        db_password = self.parser.get('postgresql', 'password', fallback='')
        
        self.conn = psycopg2.connect(
            dbname=db_name,
            user=db_user,
            host=db_host,
            password=db_password
        )
        self.conn.autocommit = False

    def get_cursor(self):
        return self.conn.cursor(cursor_factory=RealDictCursor)

    # User Management
    def get_user(self, email: str):
        with self.get_cursor() as cur:
            cur.execute('SELECT id, first_name, last_name, password_hash FROM users WHERE email = %s', (email,))
            user = cur.fetchone()
            return user

    def add_session(self, user_id: int, token: str, expires_at: datetime):
        with self.get_cursor() as cur:
            cur.execute('INSERT INTO user_sessions (user_id, token, expires_at) VALUES (%s, %s, %s)', (user_id, token, expires_at))
            self.conn.commit()

    def check_session(self, token: str):
        with self.get_cursor() as cur:
            cur.execute('SELECT user_id FROM user_sessions WHERE token = %s AND expires_at > NOW()', (token,))
            user = cur.fetchone()
            return user['user_id'] if user else None

    # Kiosk Management
    def get_all_kiosks(self):
        with self.get_cursor() as cur:
            cur.execute('SELECT id, kiosk_location, is_active FROM kiosks ORDER BY id')
            kiosks = cur.fetchall()
            return kiosks

    def get_kiosk(self, kiosk_id: int):
        with self.get_cursor() as cur:
            cur.execute('SELECT id, kiosk_location, is_active FROM kiosks WHERE id = %s', (kiosk_id,))
            kiosk = cur.fetchone()
            return kiosk

    def create_kiosk(self, kiosk_location: str, is_active: bool):
        with self.get_cursor() as cur:
            cur.execute('INSERT INTO kiosks (kiosk_location, is_active) VALUES (%s, %s) RETURNING id', (kiosk_location, is_active))
            kiosk_id = cur.fetchone()['id']
            self.conn.commit()
            return kiosk_id

    def update_kiosk(self, kiosk_id: int, kiosk_location: Optional[str], is_active: Optional[bool]):
        with self.get_cursor() as cur:
            updates = []
            params = []
            if kiosk_location is not None:
                updates.append('kiosk_location = %s')
                params.append(kiosk_location)
            if is_active is not None:
                updates.append('is_active = %s')
                params.append(is_active)
            params.append(kiosk_id)
            
            if updates:
                query = f"UPDATE kiosks SET {', '.join(updates)} WHERE id = %s"
                cur.execute(query, params)
                self.conn.commit()

    def delete_kiosk(self, kiosk_id: int):
        with self.get_cursor() as cur:
            cur.execute('DELETE FROM kiosks WHERE id = %s', (kiosk_id,))
            self.conn.commit()

    # Media Items
    def get_media_items(self, kiosk_id: Optional[int] = None):
        with self.get_cursor() as cur:
            if kiosk_id:
                cur.execute('SELECT id, kiosk_id, format, item_url, "order", display_time FROM media_items WHERE kiosk_id = %s ORDER BY "order"', (kiosk_id,))
            else:
                cur.execute('SELECT id, kiosk_id, format, item_url, "order", display_time FROM media_items ORDER BY kiosk_id, "order"')
            items = cur.fetchall()
            return items

    def get_media_item(self, item_id: int):
        with self.get_cursor() as cur:
            cur.execute('SELECT id, kiosk_id, format, item_url, "order", display_time FROM media_items WHERE id = %s', (item_id,))
            item = cur.fetchone()
            return item

    def create_media_item(self, kiosk_id: int, format: str, item_url: str, order: int, display_time: int):
        with self.get_cursor() as cur:
            cur.execute('INSERT INTO media_items (kiosk_id, format, item_url, "order", display_time) VALUES (%s, %s, %s, %s, %s) RETURNING id', 
                       (kiosk_id, format, item_url, order, display_time))
            item_id = cur.fetchone()['id']
            self.conn.commit()
            return item_id

    def update_media_item(self, item_id: int, format: Optional[str], item_url: Optional[str], order: Optional[int], display_time: Optional[int]):
        with self.get_cursor() as cur:
            updates = []
            params = []
            if format is not None:
                updates.append('format = %s')
                params.append(format)
            if item_url is not None:
                updates.append('item_url = %s')
                params.append(item_url)
            if order is not None:
                updates.append('"order" = %s')
                params.append(order)
            if display_time is not None:
                updates.append('display_time = %s')
                params.append(display_time)
            params.append(item_id)
            
            if updates:
                query = f"UPDATE media_items SET {', '.join(updates)} WHERE id = %s"
                cur.execute(query, params)
                self.conn.commit()

    def delete_media_item(self, item_id: int):
        with self.get_cursor() as cur:
            cur.execute('DELETE FROM media_items WHERE id = %s', (item_id,))
            self.conn.commit()

    # Announcements
    def get_announcements(self, kiosk_id: Optional[int] = None, active_only: bool = False):
        with self.get_cursor() as cur:
            query = 'SELECT id, kiosk_id, title, announcement_text, is_active, expires_at FROM announcements'
            params = []
            conditions = []
            
            if kiosk_id:
                conditions.append('kiosk_id = %s')
                params.append(kiosk_id)
            if active_only:
                conditions.append('is_active = TRUE')
                conditions.append('expires_at > NOW()')
            
            if conditions:
                query += ' WHERE ' + ' AND '.join(conditions)
            query += ' ORDER BY id DESC'
            
            cur.execute(query, params)
            announcements = cur.fetchall()
            return announcements

    def get_announcement(self, announcement_id: int):
        with self.get_cursor() as cur:
            cur.execute('SELECT id, kiosk_id, title, announcement_text, is_active, expires_at FROM announcements WHERE id = %s', (announcement_id,))
            announcement = cur.fetchone()
            return announcement

    def create_announcement(self, kiosk_id: int, title: str, announcement_text: str, is_active: bool, expires_at: datetime):
        with self.get_cursor() as cur:
            cur.execute('INSERT INTO announcements (kiosk_id, title, announcement_text, is_active, expires_at) VALUES (%s, %s, %s, %s, %s) RETURNING id',
                       (kiosk_id, title, announcement_text, is_active, expires_at))
            announcement_id = cur.fetchone()['id']
            self.conn.commit()
            return announcement_id

    def update_announcement(self, announcement_id: int, title: Optional[str], announcement_text: Optional[str], is_active: Optional[bool], expires_at: Optional[datetime]):
        with self.get_cursor() as cur:
            updates = []
            params = []
            if title is not None:
                updates.append('title = %s')
                params.append(title)
            if announcement_text is not None:
                updates.append('announcement_text = %s')
                params.append(announcement_text)
            if is_active is not None:
                updates.append('is_active = %s')
                params.append(is_active)
            if expires_at is not None:
                updates.append('expires_at = %s')
                params.append(expires_at)
            params.append(announcement_id)
            
            if updates:
                query = f"UPDATE announcements SET {', '.join(updates)} WHERE id = %s"
                cur.execute(query, params)
                self.conn.commit()

    def delete_announcement(self, announcement_id: int):
        with self.get_cursor() as cur:
            cur.execute('DELETE FROM announcements WHERE id = %s', (announcement_id,))
            self.conn.commit()

    # Avatar Sessions
    def get_avatar_sessions(self, kiosk_id: Optional[int] = None):
        with self.get_cursor() as cur:
            if kiosk_id:
                cur.execute('SELECT id, kiosk_id, started_at, ended_at, token FROM avatar_sessions WHERE kiosk_id = %s ORDER BY started_at DESC', (kiosk_id,))
            else:
                cur.execute('SELECT id, kiosk_id, started_at, ended_at, token FROM avatar_sessions ORDER BY started_at DESC')
            sessions = cur.fetchall()
            return sessions

    def get_avatar_session(self, session_id: int):
        with self.get_cursor() as cur:
            cur.execute('SELECT id, kiosk_id, started_at, ended_at, token FROM avatar_sessions WHERE id = %s', (session_id,))
            session = cur.fetchone()
            return session

    def create_avatar_session(self, kiosk_id: int, token: str):
        with self.get_cursor() as cur:
            cur.execute('INSERT INTO avatar_sessions (kiosk_id, token) VALUES (%s, %s) RETURNING id', (kiosk_id, token))
            session_id = cur.fetchone()['id']
            self.conn.commit()
            return session_id

    def end_avatar_session(self, session_id: int):
        with self.get_cursor() as cur:
            cur.execute('UPDATE avatar_sessions SET ended_at = NOW() WHERE id = %s', (session_id,))
            self.conn.commit()

    # Avatar Messages
    def get_avatar_messages(self, session_id: int):
        with self.get_cursor() as cur:
            cur.execute('SELECT id, session_id, sender, message_text, created_at FROM avatar_messages WHERE session_id = %s ORDER BY created_at', (session_id,))
            messages = cur.fetchall()
            return messages

    def create_avatar_message(self, session_id: int, sender: str, message_text: str):
        with self.get_cursor() as cur:
            cur.execute('INSERT INTO avatar_messages (session_id, sender, message_text) VALUES (%s, %s, %s) RETURNING id',
                       (session_id, sender, message_text))
            message_id = cur.fetchone()['id']
            self.conn.commit()
            return message_id

    # Sensor Readings
    def get_sensor_readings(self, kiosk_id: int, limit: int = 100):
        with self.get_cursor() as cur:
            cur.execute('SELECT id, kiosk_id, recorded_at, temperature, humidity, pressure, air_quality, current, voltage FROM sensor_readings WHERE kiosk_id = %s ORDER BY recorded_at DESC LIMIT %s',
                       (kiosk_id, limit))
            readings = cur.fetchall()
            return readings

    def create_sensor_reading(self, kiosk_id: int, temperature: Optional[float], humidity: Optional[float], 
                             pressure: Optional[float], air_quality: Optional[float], 
                             current: Optional[float], voltage: Optional[float]):
        with self.get_cursor() as cur:
            cur.execute('''INSERT INTO sensor_readings (kiosk_id, temperature, humidity, pressure, air_quality, current, voltage) 
                          VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id''',
                       (kiosk_id, temperature, humidity, pressure, air_quality, current, voltage))
            reading_id = cur.fetchone()['id']
            self.conn.commit()
            return reading_id

    def __del__(self):
        if hasattr(self, 'conn'):
            self.conn.close()