from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data"
REPLAY_DIR = BASE_DIR / "replay"
MODEL_DIR = BASE_DIR / "models"
MODEL_PATH = MODEL_DIR / "ids_rf.joblib"
DB_PATH = BASE_DIR / "alerts.db"
