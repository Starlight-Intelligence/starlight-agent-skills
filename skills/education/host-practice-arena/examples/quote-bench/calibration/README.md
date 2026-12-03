# First agent calibration

Two separate Codex agent sessions each answered four synthetic quotes. Both could use arithmetic tools, both received the same business rules, and one received an additional preflight checklist. The baseline used Python integer arithmetic. The coached session used Python Decimal and had already written an unrelated quote-quality study. Each session handled its four cases together. Identity, clock time, and token cost were not independently attested. No person, customer, third-party model or monetary transaction was involved.

The deterministic grader read the eight submitted files before the comparison process opened the condition key. All four pairs tied: baseline 4/4, coached 4/4. This confirms the grader can run end to end. It supplies no measured coaching effect or product demand. Use fresh cases with incomplete or conflicting inputs, stricter handoff rules, and separately recruited human and mixed teams to test transfer. This calibration is public and unsuitable as a hidden contest final.

To reproduce, run the skill's scripts/evaluate-runs.mjs against examples/quote-bench/plan.json, examples/quote-bench/cases.json, and examples/quote-bench/calibration/unsigned-outputs. Its stdout should match scores.json. Run evaluate-practice-evidence's scripts/compare.py with plan.json, scores.json and key.json to reproduce report.json.
