#!/usr/bin/env python3
"""Human-owned data and evaluation harness.

Agents must not edit this file. It is intentionally unconfigured.
It does not download sources, define a metric, or write results.
"""

from __future__ import annotations

import sys
from pathlib import Path

STATUS = "UNCONFIGURED"

_PROGRAM = Path(__file__).resolve().parents[1] / "program.md"
_REQUIRED_LINES = (
    "Objective:",
    "Metric:",
    "Dataset:",
    "Harness:",
    "Time budget:",
    "Memory budget:",
)


def configuration_errors() -> list[str]:
    """Return every reason the harness and program are not ready to run."""
    errors: list[str] = []
    if STATUS != "CONFIGURED":
        errors.append("harness status is UNCONFIGURED")

    if not _PROGRAM.is_file():
        errors.append("program.md is missing")
        return errors

    text = _PROGRAM.read_text(encoding="utf-8")
    gate_lines = [line.strip() for line in text.splitlines() if line.startswith("Gate:")]
    if gate_lines != ["Gate: APPROVED"]:
        errors.append("program.md gate is not APPROVED")

    for prefix in _REQUIRED_LINES:
        values = [
            line[len(prefix) :].strip()
            for line in text.splitlines()
            if line.startswith(prefix)
        ]
        if len(values) != 1 or values[0] in {"", "UNSET"}:
            label = prefix[:-1]
            errors.append(f"{label} is not approved")
    return errors


def main() -> int:
    errors = configuration_errors()
    if errors:
        sys.stderr.write("UNCONFIGURED: " + "; ".join(errors) + "\n")
        return 2
    sys.stderr.write("UNCONFIGURED: prepare.py has no data preparation implemented.\n")
    return 2


if __name__ == "__main__":
    sys.exit(main())
