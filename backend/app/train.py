import json
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, roc_auc_score, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from .config import DATA_DIR, MODEL_DIR, MODEL_PATH
from .features import prepare_frame, build_preprocessor, ALL_FEATURE_COLS


def train_model(csv_path=None):
    csv_path = csv_path or DATA_DIR / "ids_train.csv"
    if not csv_path.exists():
        raise FileNotFoundError(f"Training dataset not found: {csv_path}")

    df = pd.read_csv(csv_path)
    if "label" not in df.columns:
        raise ValueError("Dataset must contain a 'label' column with 0=benign and 1=malicious")

    X = prepare_frame(df)
    y = pd.to_numeric(df["label"], errors="coerce").fillna(0).astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = Pipeline([
        ("preprocessor", build_preprocessor()),
        ("classifier", RandomForestClassifier(
            n_estimators=300,
            max_depth=20,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1
        ))
    ])
    model.fit(X_train, y_train)
    proba = model.predict_proba(X_test)[:, 1]
    pred = (proba >= 0.50).astype(int)

    report = classification_report(y_test, pred, output_dict=True, zero_division=0)
    metrics = {
        "roc_auc": float(roc_auc_score(y_test, proba)),
        "confusion_matrix": confusion_matrix(y_test, pred).tolist(),
        "classification_report": report,
        "features": ALL_FEATURE_COLS,
        "threshold": 0.50,
        "dataset_rows": int(len(df)),
    }

    MODEL_DIR.mkdir(exist_ok=True)
    joblib.dump({"model": model, "metrics": metrics, "threshold": 0.50}, MODEL_PATH)
    (MODEL_DIR / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


if __name__ == "__main__":
    result = train_model()
    print(json.dumps(result, indent=2))
