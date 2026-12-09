#!/usr/bin/env python3
"""Build a card-name -> Scryfall image URL map for the static explorer."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SUBMISSIONS_PATH = ROOT / "docs" / "data" / "submissions.json"
OUTPUT_PATH = ROOT / "docs" / "data" / "card-images.json"
COLLECTION_URL = "https://api.scryfall.com/cards/collection"
CHUNK_SIZE = 75
REQUEST_DELAY = 0.12


def card_image(card: dict) -> str | None:
    image = (card.get("image_uris") or {}).get("normal")
    if image:
        return image
    for face in card.get("card_faces") or []:
        image = (face.get("image_uris") or {}).get("normal")
        if image:
            return image
    return None


def fetch_chunk(names: list[str]) -> tuple[dict[str, str], list[str]]:
    payload = json.dumps({"identifiers": [{"name": name} for name in names]}).encode("utf-8")
    request = urllib.request.Request(
        COLLECTION_URL,
        data=payload,
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
            "User-Agent": "3cb-whimsy-ranking/1.0",
        },
        method="POST",
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                result = json.load(response)
            break
        except urllib.error.HTTPError as error:
            if error.code != 429 and error.code < 500:
                raise
            time.sleep(1.5 * (attempt + 1))
        except (urllib.error.URLError, TimeoutError):
            time.sleep(1.5 * (attempt + 1))
    else:
        raise RuntimeError("Scryfall collection request failed after retries")

    images: dict[str, str] = {}
    for card in result.get("data", []):
        image = card_image(card)
        if not image:
            continue
        images[card["name"].lower()] = image
        front_name = card["name"].split(" // ", 1)[0]
        images[front_name.lower()] = image
    missing = [item["name"] for item in result.get("not_found", [])]
    return images, missing


def main() -> None:
    submissions = json.loads(SUBMISSIONS_PATH.read_text(encoding="utf-8"))
    names = sorted({
        card
        for submission in submissions
        for card in submission["deck"].split(" | ")
        if card
    })
    print(f"Resolving {len(names)} unique cards…")

    images: dict[str, str] = {}
    missing: list[str] = []
    for start in range(0, len(names), CHUNK_SIZE):
        chunk = names[start:start + CHUNK_SIZE]
        chunk_images, chunk_missing = fetch_chunk(chunk)
        images.update(chunk_images)
        missing.extend(chunk_missing)
        print(f"  {min(start + CHUNK_SIZE, len(names))}/{len(names)}")
        time.sleep(REQUEST_DELAY)

    OUTPUT_PATH.write_text(
        json.dumps(images, ensure_ascii=False, separators=(",", ":"), sort_keys=True),
        encoding="utf-8",
    )
    print(f"Wrote {OUTPUT_PATH.relative_to(ROOT)}: {len(images)} card names, {len(missing)} missing")
    for name in missing:
        print(f"  missing: {name}")


if __name__ == "__main__":
    main()
