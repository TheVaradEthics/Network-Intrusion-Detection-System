# IDS Simulation Frontend

Beginner-friendly React + Vite dashboard for the Network Intrusion Detection System Simulation.

## Features

- Clear full-form labels for cybersecurity terms
- Machine Learning Risk Score trend chart
- Alert Severity Breakdown chart
- Top malicious source IP visualization
- Ready-to-test sample flows: benign, port scan, SYN flood, DNS tunneling
- Human-readable alert reasons
- Recent alert investigation table

## Run

```bash
npm install
npm run dev
```

Open the URL shown in the terminal, usually:

```bash
http://localhost:5173
```

Make sure the backend is running first:

```bash
uvicorn app.main:app --reload
```
