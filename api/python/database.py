# database.py - SQLite Database for Career Genius
import sqlite3
import json
from datetime import datetime

class UserDatabase:
    def __init__(self, db_name='career_genius.db'):
        self.db_name = db_name
        self.conn = None
        self.cursor = None
        self.init_database()
    
    def init_database(self):
        """Initialize database with required tables"""
        try:
            self.conn = sqlite3.connect(self.db_name, check_same_thread=False)
            self.cursor = self.conn.cursor()
            
            # Create users table
            self.cursor.execute('''
                CREATE TABLE IF NOT EXISTS users (
                    user_id TEXT PRIMARY KEY,
                    profile_data TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # Create chat_history table
            self.cursor.execute('''
                CREATE TABLE IF NOT EXISTS chat_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT,
                    session_id TEXT,
                    user_message TEXT,
                    bot_response TEXT,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (user_id)
                )
            ''')
            
            # Create user_sessions table
            self.cursor.execute('''
                CREATE TABLE IF NOT EXISTS user_sessions (
                    session_id TEXT PRIMARY KEY,
                    user_id TEXT,
                    title TEXT,
                    context_data TEXT,
                    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (user_id)
                )
            ''')

            # Migration: Ensure session_id exists in chat_history
            try:
                self.cursor.execute('ALTER TABLE chat_history ADD COLUMN session_id TEXT')
            except sqlite3.OperationalError:
                pass # Already exists

            # Migration: Ensure title exists in user_sessions
            try:
                self.cursor.execute('ALTER TABLE user_sessions ADD COLUMN title TEXT DEFAULT "New Conversation"')
            except sqlite3.OperationalError:
                pass # Already exists
            
            self.conn.commit()
            print(f"[OK] Database initialized: {self.db_name}")
            
        except Exception as e:
            print(f"[ERROR] Database initialization failed: {e}")
            raise
    
    def save_user_profile(self, user_id, profile_data):
        """Save or update user profile"""
        try:
            profile_json = json.dumps(profile_data)
            
            # Check if user exists
            self.cursor.execute('SELECT user_id FROM users WHERE user_id = ?', (user_id,))
            exists = self.cursor.fetchone()
            
            if exists:
                # Update existing profile
                self.cursor.execute('''
                    UPDATE users 
                    SET profile_data = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = ?
                ''', (profile_json, user_id))
            else:
                # Insert new profile
                self.cursor.execute('''
                    INSERT INTO users (user_id, profile_data)
                    VALUES (?, ?)
                ''', (user_id, profile_json))
            
            self.conn.commit()
            return True
            
        except Exception as e:
            print(f"[ERROR] Failed to save user profile: {e}")
            return False
    
    def get_user_profile(self, user_id):
        """Get user profile by user_id"""
        try:
            self.cursor.execute('''
                SELECT profile_data FROM users WHERE user_id = ?
            ''', (user_id,))
            
            result = self.cursor.fetchone()
            if result and result[0]:
                return json.loads(result[0])
            return None
            
        except Exception as e:
            print(f"[ERROR] Failed to get user profile: {e}")
            return None
    
    def save_chat(self, user_id, user_message, bot_response, session_id=None):
        """Save chat message to history"""
        try:
            self.cursor.execute('''
                INSERT INTO chat_history (user_id, session_id, user_message, bot_response)
                VALUES (?, ?, ?, ?)
            ''', (user_id, session_id, user_message, bot_response))
            
            # Update last activity in session
            if session_id:
                self.cursor.execute('''
                    UPDATE user_sessions SET last_activity = CURRENT_TIMESTAMP
                    WHERE session_id = ?
                ''', (session_id,))
            
            self.conn.commit()
            return True
            
        except Exception as e:
            print(f"[ERROR] Failed to save chat: {e}")
            return False

    def get_chat_history_by_session(self, session_id):
        """Get chat history for a specific session"""
        try:
            self.cursor.execute('''
                SELECT user_message, bot_response, timestamp 
                FROM chat_history 
                WHERE session_id = ? 
                ORDER BY timestamp ASC
            ''', (session_id,))
            
            history = []
            for row in self.cursor.fetchall():
                history.append({
                    'user_message': row[0],
                    'bot_response': row[1],
                    'timestamp': row[2]
                })
            return history
        except Exception as e:
            print(f"[ERROR] Failed to get session history: {e}")
            return []
    
    def get_chat_history(self, user_id, limit=50):
        """Get chat history for a user"""
        try:
            self.cursor.execute('''
                SELECT user_message, bot_response, timestamp 
                FROM chat_history 
                WHERE user_id = ? 
                ORDER BY timestamp DESC 
                LIMIT ?
            ''', (user_id, limit))
            
            history = []
            for row in self.cursor.fetchall():
                history.append({
                    'user_message': row[0],
                    'bot_response': row[1],
                    'timestamp': row[2]
                })
            
            # Return in chronological order
            return list(reversed(history))
            
        except Exception as e:
            print(f"[ERROR] Failed to get chat history: {e}")
            return []
    
    def save_session(self, session_id, user_id, title="New Conversation", context_data=None):
        """Save user session data"""
        try:
            context_json = json.dumps(context_data) if context_data else "{}"
            
            self.cursor.execute('''
                INSERT OR REPLACE INTO user_sessions 
                (session_id, user_id, title, context_data, last_activity)
                VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            ''', (session_id, user_id, title, context_json))
            
            self.conn.commit()
            return True
            
        except Exception as e:
            print(f"[ERROR] Failed to save session: {e}")
            return False

    def get_user_sessions(self, user_id):
        """Get all sessions for a user"""
        try:
            self.cursor.execute('''
                SELECT session_id, title, start_time, last_activity 
                FROM user_sessions 
                WHERE user_id = ? 
                ORDER BY last_activity DESC
            ''', (user_id,))
            
            sessions = []
            for row in self.cursor.fetchall():
                sessions.append({
                    'session_id': row[0],
                    'title': row[1],
                    'start_time': row[2],
                    'last_activity': row[3]
                })
            return sessions
        except Exception as e:
            print(f"[ERROR] Failed to get user sessions: {e}")
            return []

    def update_session_title(self, session_id, title):
        """Update the title of a session"""
        try:
            self.cursor.execute('''
                UPDATE user_sessions SET title = ? WHERE session_id = ?
            ''', (title, session_id))
            self.conn.commit()
            return True
        except Exception as e:
            print(f"[ERROR] Failed to update session title: {e}")
            return False
    
    def get_session(self, session_id):
        """Get user session data"""
        try:
            self.cursor.execute('''
                SELECT context_data FROM user_sessions WHERE session_id = ?
            ''', (session_id,))
            
            result = self.cursor.fetchone()
            if result and result[0]:
                return json.loads(result[0])
            return None
            
        except Exception as e:
            print(f"[ERROR] Failed to get session: {e}")
            return None
    
    def cleanup_old_sessions(self, days_old=7):
        """Clean up old sessions"""
        try:
            self.cursor.execute('''
                DELETE FROM user_sessions 
                WHERE last_activity < datetime('now', ?)
            ''', (f'-{days_old} days',))
            
            self.conn.commit()
            return self.cursor.rowcount
            
        except Exception as e:
            print(f"[ERROR] Failed to cleanup sessions: {e}")
            return 0
    
    def get_all_users(self):
        """Get all user IDs (for admin purposes)"""
        try:
            self.cursor.execute('SELECT user_id FROM users')
            return [row[0] for row in self.cursor.fetchall()]
        except Exception as e:
            print(f"[ERROR] Failed to get users: {e}")
            return []
    
    def close(self):
        """Close database connection"""
        try:
            if self.conn:
                self.conn.close()
        except:
            pass