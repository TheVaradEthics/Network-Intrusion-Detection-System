# Network Intrusion Detection System (IDS) Simulation

A professional **Network Intrusion Detection System (IDS) Simulation** project that detects suspicious network traffic using a hybrid approach: **Machine Learning-based detection** plus **signature-based rules**. The system provides a FastAPI backend for scoring network flows and a React dashboard for visualizing alerts, trends, malicious sources, and detection reasons.

---

## Project Overview

This project simulates how modern Security Operations Center (SOC) and Network Operations Center (NOC) teams monitor network traffic for suspicious activity. It accepts network flow records, extracts useful features, applies a trained Machine Learning model, checks known attack signatures, stores alerts in a database, and displays security insights on a web dashboard.

The system can detect common network threats such as:

- Port Scan Attack
- SYN Flood / Denial of Service Attack
- DNS Tunneling Suspicious Traffic
- Brute Force-style Suspicious Login Flow
- Generic Malicious Network Flow
- Normal / Benign Traffic

---

## Key Features

### Backend Features

- FastAPI-based REST API
- Machine Learning model using Random Forest
- Signature-based detection engine
- Hybrid detection decision using ML score and rule matches
- SQLite database for storing alerts
- Sample IDS dataset included
- Training endpoint and script
- Flow scoring endpoint
- Statistics endpoint for dashboard
- Alert listing endpoint
- Clear risk scoring and detection reasons
- Replay feeder script for live simulation

### Frontend Features

- React + Vite dashboard
- Beginner-friendly labels and explanations
- Backend API connection status
- Total traffic and malicious alert counters
- Risk score visualization
- Alert severity breakdown chart
- Top suspicious source IP chart
- Recent alerts table
- Sample attack buttons for easy testing
- Single-flow prediction form
- Clear explanation of ML and signature results

---

## Technologies Used

### Backend

- Python
- FastAPI
- Uvicorn
- Pandas
- Scikit-learn
- Joblib
- SQLite
- Pydantic

### Frontend

- React
- Vite
- JavaScript
- CSS
- Recharts
- Fetch API

---

## Project Structure

```bash
Network-Intrusion-Detection-System/
│
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── train.py
│   │   ├── features.py
│   │   ├── signatures.py
│   │   └── database.py
│   │
│   ├── data/
│   │   └── ids_train.csv
│   │
│   ├── models/
│   │   └── ids_rf.joblib
│   │
│   ├── replay/
│   │   ├── flows_demo.csv
│   │   └── feeder.py
│   │
│   ├── alerts.db
│   ├── requirements.txt
│   ├── README.md
│   └── .gitignore
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   │
│   ├── public/
│   ├── package.json
│   ├── index.html
│   ├── vite.config.js
│   └── README.md
│
├── README.md
└── .gitignore
```

---

## How the System Works

The IDS simulation follows this pipeline:

```text
Network Flow Input
        ↓
Feature Extraction
        ↓
Machine Learning Model Prediction
        ↓
Signature Rule Matching
        ↓
Hybrid Detection Decision
        ↓
Alert Stored in SQLite
        ↓
React Dashboard Visualization
```

The Machine Learning model predicts whether a flow is benign or malicious. The signature engine checks for known attack patterns such as port scans, SYN floods, and DNS tunneling. If either the ML model or a signature rule marks the flow as suspicious, an alert is generated.

---

## Backend Setup

### 1. Open Backend Folder

```bash
cd backend
```

### 2. Create Virtual Environment

```bash
python -m venv venv
```

### 3. Activate Virtual Environment

For Windows PowerShell:

```bash
venv\Scripts\activate
```

For Linux/Mac:

```bash
source venv/bin/activate
```

### 4. Install Dependencies

```bash
pip install -r requirements.txt
```

### 5. Train the Machine Learning Model

```bash
python -m app.train
```

This will train the Random Forest IDS model and save it inside the `models/` folder.

### 6. Run Backend Server

```bash
uvicorn app.main:app --reload
```

Backend will run at:

```text
http://127.0.0.1:8000
```

Swagger API documentation:

```text
http://127.0.0.1:8000/docs
```

---

## Frontend Setup

### 1. Open Frontend Folder

```bash
cd frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run Frontend

```bash
npm run dev
```

Frontend will run at:

```text
http://localhost:5173
```

---

## Important API Endpoints

### Health Check

```http
GET /health
```

Checks whether the backend server is running.

### Train Model

```http
POST /train
```

Trains or retrains the IDS Machine Learning model.

### Score Network Flow

```http
POST /score
```

Accepts one network flow and returns whether it is malicious.

### Get Dashboard Statistics

```http
GET /stats
```

Returns total traffic, malicious count, top sources, and recent alerts.

### Get Alerts

```http
GET /alerts
```

Returns stored alert records.

### Clear Alerts

```http
DELETE /alerts
```

Clears all alert records from the SQLite database.

---

## Sample Input for Testing

Open Swagger:

```text
http://127.0.0.1:8000/docs
```

Go to:

```text
POST /score → Try it out
```

Paste this sample Port Scan Attack:

```json
{
  "duration": 2.0,
  "src_bytes": 800,
  "dst_bytes": 120,
  "pkts": 150,
  "mean_pkt_len": 60,
  "std_pkt_len": 15,
  "syn_cnt": 90,
  "rst_cnt": 10,
  "proto": "tcp",
  "service": "scan",
  "dns_qps": 0,
  "unique_dports": 35,
  "src": "10.0.0.55",
  "dst": "192.168.1.100"
}
```

Expected result:

```text
Malicious: True
Signature: PORT_SCAN
Risk: High
```

---

## Sample Normal Traffic

```json
{
  "duration": 12.5,
  "src_bytes": 1200,
  "dst_bytes": 8500,
  "pkts": 35,
  "mean_pkt_len": 277,
  "std_pkt_len": 45,
  "syn_cnt": 1,
  "rst_cnt": 0,
  "proto": "tcp",
  "service": "http",
  "dns_qps": 0,
  "unique_dports": 1,
  "src": "192.168.1.10",
  "dst": "93.184.216.34"
}
```

Expected result:

```text
Mostly Benign / Low Risk
```

---

## Running the Replay Simulation

The backend includes a replay feeder script that sends multiple flow records to the `/score` endpoint.

Make sure backend is running, then execute:

```bash
python replay/feeder.py
```

The dashboard will automatically show new alerts and updated statistics.

---

## Detection Logic

### Machine Learning Detection

The ML model uses network flow features such as:

- Duration
- Source bytes
- Destination bytes
- Packet count
- Bytes per second
- Packets per second
- Mean packet length
- Standard deviation of packet length
- SYN flag count
- RST flag count
- Protocol
- Service

### Signature-Based Detection

The signature engine checks known patterns:

| Signature | Meaning |
|---|---|
| PORT_SCAN | Many destination ports contacted in a short time |
| SYN_FLOOD | Very high SYN packets and packets per second |
| DNS_TUNNEL | Excessive DNS queries per second |

---

## Dashboard Explanation

The dashboard is designed so that even beginners can understand the IDS output.

| Section | Purpose |
|---|---|
| Backend API Connection | Shows whether frontend is connected to backend |
| Total Network Flows | Total scored traffic records |
| Malicious Alerts | Number of suspicious flows |
| Risk Score Trend | Shows recent risk score changes |
| Alert Severity Breakdown | Shows Low, Medium, and High risk alerts |
| Top Source IP Addresses | Shows IPs generating the most malicious traffic |
| Recent Alerts | Displays latest suspicious flows and reasons |
| Flow Prediction Form | Allows manual testing of network traffic |

---

## Common Errors and Fixes

### Uvicorn Not Recognized

Install dependencies again:

```bash
pip install -r requirements.txt
```

Then run:

```bash
python -m uvicorn app.main:app --reload
```

### Model Not Found

Train the model:

```bash
python -m app.train
```

### Frontend Failed to Fetch

Make sure backend is running at:

```text
http://127.0.0.1:8000
```

Also check that CORS is enabled in the backend.

### npm Not Recognized

Install Node.js from the official Node.js website, then restart VS Code or terminal.

---

## Future Enhancements

- Add authentication for dashboard access
- Add real PCAP parsing using Scapy or Zeek logs
- Add Suricata/Snort rule import support
- Add email or Telegram alert notifications
- Add GeoIP lookup for suspicious IP addresses
- Add model explainability using feature importance
- Add Docker support
- Add PostgreSQL database support
- Add Kafka-based streaming pipeline

---

## Real-World Applications

This project can be useful for:

- Cybersecurity lab demonstrations
- College final-year or mini projects
- SOC analyst training
- Blue-team learning
- IDS/NDR concept demonstration
- Network security monitoring simulation
- Cloud VPC flow log analysis practice

---

## Author

**Varad Payghan**  
B.Tech Computer Science Engineering  
Shreeyash College of Engineering & Technology

---

## License

This project is created for educational and learning purposes. You can modify and enhance it for college projects, cybersecurity demonstrations, and portfolio use.
