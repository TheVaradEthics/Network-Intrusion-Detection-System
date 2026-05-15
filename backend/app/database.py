import sqlite3
from .config import DB_PATH


def get_connection():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("""
        CREATE TABLE IF NOT EXISTS alerts(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ts INTEGER NOT NULL,
            src TEXT,
            dst TEXT,
            proto TEXT,
            service TEXT,
            score REAL,
            label INTEGER,
            severity TEXT,
            signatures TEXT,
            reason TEXT
        )
    """)
    conn.commit()
    return conn
