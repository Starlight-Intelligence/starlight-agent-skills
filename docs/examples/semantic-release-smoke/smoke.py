"""Check the shape of an offline response fixture."""

import argparse
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture", type=Path)
    args = parser.parse_args()
    try:
        fixture = json.loads(args.fixture.read_text())
        response = fixture["response"]
        result = response.get("result")
        accepted = (
            fixture["http_status"] == 200
            and response.get("jsonrpc") == "2.0"
            and response.get("id") == 1
            and "error" not in response
            and isinstance(result, dict)
            and isinstance(result.get("messages"), list)
            and bool(result["messages"])
        )
    except (OSError, KeyError, AttributeError, TypeError, ValueError) as error:
        parser.exit(2, f"invalid fixture: {error}\n")
    print("semantic check passed" if accepted else "semantic check failed")
    return 0 if accepted else 1


if __name__ == "__main__":
    raise SystemExit(main())
