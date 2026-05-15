import time
import requests
import pandas as pd
from pathlib import Path

API_URL = "http://127.0.0.1:8000/score"
CSV_PATH = Path(__file__).resolve().parents[1] / "replay" / "flows_demo.csv"


def main():
    df = pd.read_csv(CSV_PATH)
    for _, row in df.iterrows():
        payload = row.dropna().to_dict()
        res = requests.post(API_URL, json=payload, timeout=10)
        print(res.status_code, res.json())
        time.sleep(0.25)


if __name__ == "__main__":
    main()
