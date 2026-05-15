import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.impute import SimpleImputer

BASE_NUM_COLS = [
    "duration", "src_bytes", "dst_bytes", "pkts", "mean_pkt_len", "std_pkt_len",
    "syn_cnt", "rst_cnt", "dns_qps", "unique_dports"
]
DERIVED_NUM_COLS = ["bytes_per_s", "pkts_per_s"]
NUM_COLS = BASE_NUM_COLS + DERIVED_NUM_COLS
CAT_COLS = ["proto", "service"]
ALL_FEATURE_COLS = NUM_COLS + CAT_COLS


def prepare_frame(df: pd.DataFrame) -> pd.DataFrame:
    """Create safe, model-ready flow features from raw flow data."""
    df = df.copy()
    for col in BASE_NUM_COLS:
        if col not in df.columns:
            df[col] = 0
        df[col] = pd.to_numeric(df[col], errors="coerce")

    for col in CAT_COLS:
        if col not in df.columns:
            df[col] = "UNK"
        df[col] = df[col].fillna("UNK").astype(str).str.lower()

    duration_safe = df["duration"].replace(0, np.nan).fillna(0.001).clip(lower=0.001)
    df["bytes_per_s"] = (df["src_bytes"].fillna(0) + df["dst_bytes"].fillna(0)) / duration_safe
    df["pkts_per_s"] = df["pkts"].fillna(0) / duration_safe

    df[NUM_COLS] = df[NUM_COLS].replace([np.inf, -np.inf], np.nan).fillna(0)
    return df[ALL_FEATURE_COLS]


def build_preprocessor() -> ColumnTransformer:
    numeric_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler())
    ])
    categorical_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore"))
    ])
    return ColumnTransformer([
        ("num", numeric_pipe, NUM_COLS),
        ("cat", categorical_pipe, CAT_COLS)
    ])
