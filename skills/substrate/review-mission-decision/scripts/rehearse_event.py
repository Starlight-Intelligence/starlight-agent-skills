"""Rehearse one structured CloudEvent and store its decision receipt in a tenant-local SQLite ledger."""
import argparse
import hashlib
import json
from pathlib import Path
import sqlite3

from check_decision import evaluate

EVENT_TYPE = "ai.starlight.mission.review.requested.v1"

def rehearse(event, ledger):
    if not isinstance(event, dict) or event.get("specversion") != "1.0" or event.get("type") != EVENT_TYPE:
        raise ValueError("Unsupported event type or specversion")
    for key in ("source", "id"):
        if not isinstance(event.get(key), str) or not event[key].strip():
            raise ValueError("Missing event " + key)
    if not isinstance(event.get("data"), dict):
        raise ValueError("Expected an inline decision object")
    payload = json.dumps(event, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    digest = hashlib.sha256(payload).hexdigest()
    connection = sqlite3.connect(ledger, timeout=10)
    try:
        with connection:
            connection.execute("BEGIN IMMEDIATE")
            connection.execute("CREATE TABLE IF NOT EXISTS receipts (source TEXT, id TEXT, digest TEXT NOT NULL, receipt TEXT NOT NULL, PRIMARY KEY (source, id))")
            key = (event["source"], event["id"])
            row = connection.execute("SELECT digest, receipt FROM receipts WHERE source=? AND id=?", key).fetchone()
            if row:
                if row[0] != digest:
                    raise ValueError("Event identity reused with different content")
                return json.loads(row[1])
            receipt = {**evaluate(event["data"]), "source": key[0], "id": key[1], "sha256": digest}
            connection.execute("INSERT INTO receipts VALUES (?,?,?,?)", (*key, digest, json.dumps(receipt)))
            return receipt
    finally:
        connection.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("event", type=Path)
    parser.add_argument("--ledger", type=Path, required=True, help="Use a separate protected database for each tenant")
    args = parser.parse_args()
    try:
        receipt = rehearse(json.loads(args.event.read_text()), args.ledger)
    except (ValueError, OSError, sqlite3.Error) as error:
        parser.exit(2, str(error) + "\n")
    print(json.dumps(receipt, indent=2))
    raise SystemExit(1 if receipt["disposition"] == "hold" else 0)
