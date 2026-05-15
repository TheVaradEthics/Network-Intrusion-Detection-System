def sig_port_scan(flow: dict) -> bool:
    return float(flow.get("unique_dports", 0) or 0) >= 20 and flow_pkts_per_s(flow) > 50


def sig_syn_flood(flow: dict) -> bool:
    return float(flow.get("syn_cnt", 0) or 0) > 200 and flow_pkts_per_s(flow) > 500


def sig_dns_tunnel(flow: dict) -> bool:
    return float(flow.get("dns_qps", 0) or 0) > 40


def sig_dos_burst(flow: dict) -> bool:
    return float(flow.get("pkts", 0) or 0) > 1500 and flow_pkts_per_s(flow) > 300


def flow_pkts_per_s(flow: dict) -> float:
    duration = max(float(flow.get("duration", 0.001) or 0.001), 0.001)
    return float(flow.get("pkts", 0) or 0) / duration


RULES = [
    ("PORT_SCAN", sig_port_scan, "Many destination ports from one source in a short burst"),
    ("SYN_FLOOD", sig_syn_flood, "Very high SYN count and packet rate"),
    ("DNS_TUNNEL", sig_dns_tunnel, "Excessive DNS query rate"),
    ("DOS_BURST", sig_dos_burst, "Abnormally high packet burst rate"),
]


def match_signatures(flow: dict):
    hits = []
    for name, fn, reason in RULES:
        try:
            if fn(flow):
                hits.append({"name": name, "reason": reason})
        except Exception:
            continue
    return hits
