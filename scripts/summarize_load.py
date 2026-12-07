"""Calculate empirical latency p95 and error rate from JMeter CSV files."""
import csv
import math
import sys
from pathlib import Path


def summarize(path):
    with path.open(newline="", encoding="utf-8-sig") as file:
        rows = list(csv.DictReader(file))
    if not rows:
        raise ValueError(f"No samples: {path}")
    latency = sorted(int(row["elapsed"]) for row in rows)
    errors = sum(row["success"].lower() != "true" for row in rows)
    seconds = (max(int(row["timeStamp"]) + int(row["elapsed"]) for row in rows)
               - min(int(row["timeStamp"]) for row in rows)) / 1000
    return len(rows), latency[math.ceil(0.95 * len(latency)) - 1], 100 * errors / len(rows), len(rows) / max(seconds, 0.001)


def main():
    root = Path(sys.argv[1])
    print("| Utilisateurs | Requêtes | p95 (ms) | Erreurs (%) | Req/s |")
    print("|---:|---:|---:|---:|---:|")
    results = {}
    for users in (10, 25, 50, 100):
        count, p95, error, rate = summarize(root / f"{users}.jtl")
        results[users] = (p95, error)
        print(f"| {users} | {count} | {p95} | {error:.2f} | {rate:.2f} |")
    with (root / "availability.csv").open(newline="") as file:
        requests = list(csv.DictReader(file))
    successes = sum(row["http_status"] == "200" for row in requests)
    print(f"\nPendant la recréation d'un pod : {successes}/{len(requests)} requêtes HTTP 200.")
    print("Cible à 50 utilisateurs : p95 <=500 ms, erreurs <1 %. Mesures du runner, non production.")
    p95, error = results[50]
    if len(requests) != 30 or successes != len(requests):
        raise SystemExit("Objectif disponibilité du laboratoire non atteint.")
    if p95 > 500 or error >= 1:
        raise SystemExit("Objectif de charge à 50 utilisateurs non atteint.")
    print("Objectifs de disponibilité et de charge atteints.")


if __name__ == "__main__":
    main()
