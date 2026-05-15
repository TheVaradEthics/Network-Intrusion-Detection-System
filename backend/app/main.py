import json
import time
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .config import MODEL_PATH, MODEL_DIR
from .database import get_connection
from .features import prepare_frame
from .schemas import Flow, ScoreResponse
from .signatures import match_signatures
from .train import train_model

app = FastAPI(title="Network IDS Simulation API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

db = get_connection()


def ensure_model():
    if not MODEL_PATH.exists():
        train_model()
    return joblib.load(MODEL_PATH)


def severity_from(score: float, signatures: list[dict]) -> str:
    if signatures or score >= 0.85:
        return "Critical"
    if score >= 0.65:
        return "High"
    if score >= 0.50:
        return "Medium"
    return "Low"


@app.get("/")
def root():
    return {"message": "Network IDS Simulation API is running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": MODEL_PATH.exists()}


@app.post("/train")
def train():
    try:
        metrics = train_model()
        return {"message": "Model trained successfully", "metrics": metrics}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/metrics")
def metrics():
    metrics_path = MODEL_DIR / "metrics.json"
    if not metrics_path.exists():
        if not MODEL_PATH.exists():
            train_model()
    if metrics_path.exists():
        return json.loads(metrics_path.read_text(encoding="utf-8"))
    raise HTTPException(status_code=404, detail="Metrics not found")


@app.post("/score", response_model=ScoreResponse)
def score(flow: Flow):
    bundle = ensure_model()
    model = bundle["model"]
    threshold = float(bundle.get("threshold", 0.50))
    d = flow.model_dump()
    X = prepare_frame(pd.DataFrame([d]))
    probability = float(model.predict_proba(X)[0, 1])
    signatures = match_signatures(d)
    malicious = probability >= threshold or len(signatures) > 0
    severity = severity_from(probability, signatures) if malicious else "Info"
    sig_names = [hit["name"] for hit in signatures]
    reason_parts = [f"ML score {probability:.2f}"] + [f"{h['name']}: {h['reason']}" for h in signatures]
    reason = "; ".join(reason_parts)

    db.execute(
        """INSERT INTO alerts(ts, src, dst, proto, service, score, label, severity, signatures, reason)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (int(time.time()), d.get("src"), d.get("dst"), d.get("proto"), d.get("service"),
         probability, int(malicious), severity, ",".join(sig_names), reason),
    )
    db.commit()
    return ScoreResponse(malicious=malicious, score=probability, severity=severity, signatures=sig_names, reason=reason)


@app.post("/score-batch")
def score_batch(flows: list[Flow]):
    return [score(flow).model_dump() for flow in flows]


@app.get("/alerts")
def alerts(limit: int = 50):
    limit = max(1, min(limit, 200))
    cur = db.execute(
        "SELECT ts, src, dst, proto, service, score, label, severity, signatures, reason FROM alerts ORDER BY id DESC LIMIT ?",
        (limit,),
    )
    return [dict(row) for row in cur.fetchall()]


@app.get("/stats")
def stats():
    cur = db.cursor()
    cur.execute("SELECT COUNT(*), COALESCE(SUM(label),0), AVG(score) FROM alerts WHERE ts > strftime('%s','now')-86400")
    total, malicious, avg_score = cur.fetchone()
    cur.execute("SELECT src, COUNT(*) c FROM alerts WHERE label=1 GROUP BY src ORDER BY c DESC LIMIT 5")
    top_sources = [dict(row) for row in cur.fetchall()]
    cur.execute("SELECT severity, COUNT(*) count FROM alerts GROUP BY severity ORDER BY count DESC")
    severity_counts = [dict(row) for row in cur.fetchall()]
    cur.execute("SELECT ts, src, dst, proto, service, score, label, severity, signatures, reason FROM alerts ORDER BY id DESC LIMIT 25")
    recent = [dict(row) for row in cur.fetchall()]
    return {
        "last24h": {"total": int(total or 0), "malicious": int(malicious or 0), "avg_score": float(avg_score or 0)},
        "top_sources": top_sources,
        "severity_counts": severity_counts,
        "recent": recent,
    }


@app.delete("/alerts")
def clear_alerts():
    db.execute("DELETE FROM alerts")
    db.commit()
    return {"message": "All alerts cleared"}


@app.post("/upload-score-csv")
async def upload_score_csv(file: UploadFile = File(...)):
    try:
        tmp = Path("uploaded_flows.csv")
        tmp.write_bytes(await file.read())
        df = pd.read_csv(tmp)
        results = []
        for _, row in df.iterrows():
            payload = row.to_dict()
            results.append(score(Flow(**payload)).model_dump())
        tmp.unlink(missing_ok=True)
        return {"count": len(results), "results": results}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))
