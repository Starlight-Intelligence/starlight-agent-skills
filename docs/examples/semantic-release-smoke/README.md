# Semantic release smoke

This offline example checks a modeled customer release response. It uses
benign supplied fixtures and makes no network requests. Run it before
changing the expectation in a real post-deploy check.

```sh
python3 -B smoke.py present.json
python3 -B smoke.py missing.json
```

The first command exits zero. The second exits one although its recorded HTTP
status is 200. A production check should collect a fresh response from the
exact customer entry point and retain its revision, timestamp and outcome.
