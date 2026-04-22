# database.py - Optional database, won't block startup
import sqlite3
import json
from datetime import datetime

class UserDatabase:
    def __init__(self, db_name='career_genius.db'):
        self.db_name = db_name
        self.conn = None
        self.cursor = None
        try:
            self.init_database()
        except Exception as e:
            print(f"[WARNING] Database initialization failed: {e}")
            print("[INFO] Running without database support")
    
    def init_database(self):
        """Initialize database with required tables"""
        self.conn = sqlite3.connect(self.db_name, check_same_thread=False)
        self.cursor = self.conn.cursor()
        
        # Create tables
        self.cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                profile_data TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        self.cursor.execute('''
            CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT,
                user_message TEXT,
                bot_response TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        self.conn.commit()
        print(f"[OK] Database initialized: {self.db_name}")
    
    # ... rest of the methods stay the same ...