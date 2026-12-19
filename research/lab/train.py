#!/usr/bin/env python3
"""Sole mutable experiment script.

This copy implements no experiment. It exits 2 while the harness is
UNCONFIGURED or while program.md is still DRAFT/BLOCKED. It does not
write lab/results.tsv and it does not invent a metric.
"""

from __future__ import annotations

import sys
from pathlib import Path

_LAB = Path(__file__).resolve().parent
if str(_LAB) not in sys.path:
    sys.path.insert(0, str(_LAB))

import prepare


def main() -> int:
    errors = prepare.configuration_errors()
    if prepare.STATUS != "CONFIGURED" and not any(
        error.startswith("harness status") for error in errors
    ):
        errors.insert(0, "harness status is UNCONFIGURED")
    if errors:
        sys.stderr.write("UNCONFIGURED: " + "; ".join(errors) + "\n")
        return 2
    sys.stderr.write("UNCONFIGURED: train.py has no experiment implementation.\n")
    return 2


if __name__ == "__main__":
    sys.exit(main())
