from pydantic import BaseModel, Field
from typing import Optional


class Flow(BaseModel):
    duration: float = Field(1.0, ge=0)
    src_bytes: float = 0
    dst_bytes: float = 0
    pkts: float = 1
    mean_pkt_len: float = 0
    std_pkt_len: float = 0
    syn_cnt: float = 0
    rst_cnt: float = 0
    proto: str = "tcp"
    service: str = "UNK"
    dns_qps: float = 0
    unique_dports: int = 0
    src: Optional[str] = "10.0.0.10"
    dst: Optional[str] = "10.0.0.20"


class ScoreResponse(BaseModel):
    malicious: bool
    score: float
    severity: str
    signatures: list[str]
    reason: str
