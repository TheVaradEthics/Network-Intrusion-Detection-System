# Network Intrusion Detection System (IDS) Simulation - Backend

FastAPI backend for a hybrid IDS simulation using Random Forest ML detection plus lightweight signature rules.

## Features

- Train IDS model on sample flow dataset
- Score single and batch network flows
- Signature detection for Port Scan, SYN Flood, DNS Tunneling, and DoS Burst
- SQLite alert storage
- `/stats`, `/alerts`, `/metrics`, `/health` API endpoints
- CSV replay feeder for live demo simulation

## Setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m app.train
uvicorn app.main:app --reload
```

Open API docs:

```text
http://127.0.0.1:8000/docs
```

## Run live replay simulation

Keep the API running, then open a second terminal:

```bash
cd backend
venv\Scripts\activate
python scripts/feeder.py
```

## Important API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API and model status |
| POST | `/train` | Train model again |
| GET | `/metrics` | View model metrics |
| POST | `/score` | Score one network flow |
| POST | `/score-batch` | Score multiple flows |
| GET | `/stats` | Dashboard summary |
| GET | `/alerts` | Recent alerts |
| DELETE | `/alerts` | Clear alert history |

## Sample `/score` JSON

```json
{
  "duration": 0.5,
  "src_bytes": 2500,
  "dst_bytes": 100,
  "pkts": 900,
  "mean_pkt_len": 70,
  "std_pkt_len": 12,
  "syn_cnt": 350,
  "rst_cnt": 2,
  "proto": "tcp",
  "service": "http",
  "dns_qps": 0,
  "unique_dports": 40,
  "src": "172.16.0.5",
  "dst": "10.0.1.20"
}
```
