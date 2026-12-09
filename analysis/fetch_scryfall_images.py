#!/usr/bin/env python3
"""Build a card-name -> Scryfall image URL map for the static explorer.

Existing entries are reused as a cache; only new card names hit the API.
Pass --refresh to re-fetch every name.
"""

from __future__ import annotations

import argparse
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


def name_key(name: str) -> str:
    return "".join(character for character in name.lower() if character.isalnum())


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
    returned_by_key: dict[str, str] = {}
    for card in result.get("data", []):
        image = card_image(card)
        if not image:
            continue
        images[card["name"].lower()] = image
        returned_by_key[name_key(card["name"])] = image
        front_name = card["name"].split(" // ", 1)[0]
        images[front_name.lower()] = image
        returned_by_key[name_key(front_name)] = image
    for requested_name in names:
        key = requested_name.lower()
        if key not in images:
            image = returned_by_key.get(name_key(requested_name))
            if image:
                images[key] = image
    missing = [item["name"] for item in result.get("not_found", [])]
    return images, missing


def load_cache() -> dict[str, str]:
    if not OUTPUT_PATH.exists():
        return {}
    try:
        return json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--refresh",
        action="store_true",
        help="Re-fetch every card name instead of using the existing cache.",
    )
    args = parser.parse_args()

    submissions = json.loads(SUBMISSIONS_PATH.read_text(encoding="utf-8"))
    names = sorted({
        card
        for submission in submissions
        for card in submission["deck"].split(" | ")
        if card
    })
    images = {} if args.refresh else load_cache()
    missing_names = [name for name in names if name.lower() not in images]
    print(f"Resolving {len(names)} unique cards ({len(missing_names)} not cached)…")

    if not missing_names:
        print(f"All {len(names)} card names already cached; nothing to fetch.")
        return

    missing: list[str] = []
    for start in range(0, len(missing_names), CHUNK_SIZE):
        chunk = missing_names[start:start + CHUNK_SIZE]
        chunk_images, chunk_missing = fetch_chunk(chunk)
        images.update(chunk_images)
        missing.extend(chunk_missing)
        print(f"  {min(start + CHUNK_SIZE, len(missing_names))}/{len(missing_names)}")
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
