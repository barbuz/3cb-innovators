#!/usr/bin/env python3
"""Build compact JSON files for the static rankings explorer."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "output"
WEB_DATA_DIR = ROOT / "docs" / "data"


def clean(value):
    """Convert pandas/numpy scalars into JSON-safe values."""
    if value is None:
        return None
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        return None
    if pd.isna(value):
        return None
    if isinstance(value, (pd.Timestamp,)):
        return value.strftime("%Y-%m")
    if hasattr(value, "item"):
        value = value.item()
    if isinstance(value, float):
        return round(value, 4)
    return value


def records(frame: pd.DataFrame, fields: dict[str, str]) -> list[dict]:
    output = []
    for _, row in frame.iterrows():
        output.append({key: clean(row[source]) for key, source in fields.items()})
    return output


def write_json(path: Path, payload) -> None:
    path.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )


def main() -> None:
    WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)

    players = pd.read_csv(OUTPUT_DIR / "player_innovation_ranking.csv")
    decks = pd.read_csv(OUTPUT_DIR / "decks.csv")
    monthly = pd.read_csv(OUTPUT_DIR / "monthly_summary.csv")
    submissions = pd.read_csv(OUTPUT_DIR / "submissions_scored.csv")

    for frame, column in [
        (players, "first_month"),
        (players, "last_month"),
        (decks, "first_month"),
        (decks, "last_month"),
        (monthly, "month"),
        (submissions, "month"),
    ]:
        frame[column] = pd.to_datetime(frame[column])

    players["tier"] = players["current_group"].str.split().str[0]
    players = players.sort_values(["rank_all", "username"])

    player_fields = {
        "id": "player_id",
        "name": "username",
        "rank": "rank",
        "rankAll": "rank_all",
        "qualified": "qualified",
        "score": "innovation_score",
        "winAdjustedScore": "win_adjusted_innovation_score",
        "careerScore": "career_innovation_score",
        "careerRank": "career_rank",
        "rateRank": "rate_rank",
        "submissions": "submissions",
        "uniqueDecks": "unique_decks",
        "debuts": "debut_decks",
        "soloDebuts": "solo_debuts",
        "debutCredit": "debut_credit",
        "debutRate": "debut_rate",
        "soloDebutRate": "solo_debut_rate",
        "noveltyPoints": "novelty_points",
        "avgNovelty": "monthly_novelty_mean",
        "weightedNovelty": "weighted_novelty_mean",
        "monthlyWeightedNovelty": "monthly_weighted_novelty_mean",
        "effectiveSubs": "effective_submissions",
        "monthlyEffectiveMonths": "monthly_effective_months",
        "noveltyStd": "novelty_std",
        "monthlyNoveltyStd": "monthly_novelty_std",
        "months": "months_since_start",
        "activeMonths": "active_months",
        "missedMonths": "missed_months",
        "monthlyNoveltyPoints": "monthly_novelty_points",
        "avgPrior": "avg_prior_uses",
        "medianPrior": "median_prior_uses",
        "selfReuseRate": "self_reuse_rate",
        "personalNovelty": "personal_novelty_mean",
        "firstMonth": "first_month",
        "lastMonth": "last_month",
        "group": "current_group",
        "tier": "tier",
    }
    write_json(WEB_DATA_DIR / "players.json", records(players, player_fields))

    decks = decks.sort_values(["total_submissions", "first_month"], ascending=[False, True])
    deck_fields = {
        "deck": "display_deck",
        "firstMonth": "first_month",
        "lastMonth": "last_month",
        "submissions": "total_submissions",
        "players": "unique_players",
        "debutSubmissions": "debut_submissions",
        "avgPrior": "avg_prior_uses",
        "avgNovelty": "avg_novelty",
        "firstSubmitters": "first_submitters",
    }
    write_json(WEB_DATA_DIR / "decks.json", records(decks, deck_fields))

    monthly = monthly.sort_values("month")
    monthly_fields = {
        "month": "month",
        "submissions": "submissions",
        "players": "players",
        "decks": "unique_decks",
        "debuts": "debut_submissions",
        "soloDebuts": "solo_debuts",
        "debutShare": "debut_share",
        "avgPrior": "avg_prior_uses",
        "medianPrior": "median_prior_uses",
    }
    write_json(WEB_DATA_DIR / "monthly.json", records(monthly, monthly_fields))

    submissions = submissions.sort_values(["player_id", "month", "submission_id"])
    submission_fields = {
        "playerId": "player_id",
        "month": "month",
        "deck": "decklist",
        "novelty": "novelty",
        "prior": "prior_any",
        "debut": "is_debut",
        "solo": "is_solo_debut",
        "pod": "grp",
        "games": "games",
        "wins": "wins",
        "ties": "ties",
        "losses": "losses",
        "winRate": "win_rate",
        "deckTotal": "deck_total_submissions",
        "deckLater": "deck_later_uses",
    }
    write_json(
        WEB_DATA_DIR / "submissions.json",
        records(submissions, submission_fields),
    )

    busiest = monthly.loc[monthly["submissions"].idxmax()]
    meta = {
        "generatedAt": pd.Timestamp.now().strftime("%Y-%m-%d"),
        "submissions": int(len(submissions)),
        "players": int(players["player_id"].nunique()),
        "decks": int(decks.shape[0]),
        "months": int(monthly.shape[0]),
        "qualified": int(players["qualified"].sum()),
        "debutShare": round(float(submissions["is_debut"].mean()), 4),
        "medianPrior": clean(submissions["prior_any"].median()),
        "busiestMonth": busiest["month"].strftime("%Y-%m"),
        "busiestSubmissions": int(busiest["submissions"]),
        "firstMonth": monthly["month"].min().strftime("%Y-%m"),
        "lastMonth": monthly["month"].max().strftime("%Y-%m"),
        "halfLifeMonths": 12,
        "minSubmissions": 2,
        "soloDebutCredit": 1.0,
        "jointDebutCredit": 1.5,
        "scoreMethod": "weighted_sum",
        "winAdjustedScoreMethod": "novelty * min(1, win_rate / 0.5)",
        "source": "https://public.tableau.com/workbooks/3CardBlind.twb",
    }
    write_json(WEB_DATA_DIR / "meta.json", meta)

    for path in sorted(WEB_DATA_DIR.glob("*.json")):
        print(f"{path.relative_to(ROOT)}: {path.stat().st_size / 1024:.1f} KiB")


if __name__ == "__main__":
    main()
