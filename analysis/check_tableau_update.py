#!/usr/bin/env python3
"""Check whether the public 3CB Tableau workbook has a newer update timestamp."""

from __future__ import annotations

import datetime as dt
import json
import os
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
METADATA_URL = "https://public.tableau.com/profile/api/workbook/3CardBlind"
STATE_PATH = ROOT / "analysis" / "tableau_state.json"


def fetch_last_update() -> int:
    request = urllib.request.Request(
        METADATA_URL,
        headers={"User-Agent": "3cb-whimsy-ranking/1.0"},
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        payload = json.load(response)
    return int(payload["lastUpdateDate"])


def load_previous() -> int | None:
    if not STATE_PATH.exists():
        return None
    try:
        return int(json.loads(STATE_PATH.read_text(encoding="utf-8"))["lastUpdateDate"])
    except (OSError, ValueError, KeyError, TypeError):
        return None


def main() -> None:
    current = fetch_last_update()
    previous = load_previous()
    force = os.environ.get("FORCE_REFRESH", "").lower() in {"1", "true", "yes"}
    changed = force or current != previous
    last_update_iso = dt.datetime.fromtimestamp(
        current / 1000, dt.timezone.utc
    ).isoformat(timespec="seconds").replace("+00:00", "Z")

    if changed:
        STATE_PATH.write_text(
            json.dumps(
                {
                    "lastUpdateDate": current,
                    "lastUpdateIso": last_update_iso,
                },
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )

    print(
        f"changed={'true' if changed else 'false'} "
        f"lastUpdateDate={current} lastUpdateIso={last_update_iso}"
    )
    output_path = os.environ.get("GITHUB_OUTPUT")
    if output_path:
        with open(output_path, "a", encoding="utf-8") as handle:
            handle.write(f"changed={'true' if changed else 'false'}\n")
            handle.write(f"last_update_iso={last_update_iso}\n")


if __name__ == "__main__":
    main()
