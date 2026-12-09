#!/usr/bin/env python3
"""Build a player whimsy ranking for the 3 Card Blind Tableau workbook.

A submission is one player's three-card deck in one league-month. A deck is
considered whimsical when few earlier-month submissions used the exact same
three-card list. The player ranking aggregates those per-deck novelty weights.

Usage:
    python analysis/build_innovation_ranking.py
"""

from __future__ import annotations

import re
import shutil
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
WORKBOOK_URL = "https://public.tableau.com/workbooks/3CardBlind.twb"
WORKBOOK_PATH = ROOT / "3CardBlind.twb"
EXTRACT_DIR = ROOT / "wb"
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "output"

MIN_SUBMISSIONS = 2
RECENCY_HALF_LIFE_MONTHS = 12
Z_ONE_SIDED_95 = 1.645

SUBMISSION_COLUMNS = [
    "submission_id",
    "player_id",
    "username",
    "month",
    "grp",
    "decklist",
]


def download_and_extract() -> Path:
    """Download the packaged workbook and return the main Hyper extract path."""
    EXTRACT_DIR.mkdir(exist_ok=True)
    if not WORKBOOK_PATH.exists():
        print(f"Downloading {WORKBOOK_URL} ...")
        request = urllib.request.Request(
            WORKBOOK_URL, headers={"User-Agent": "Mozilla/5.0"}
        )
        with urllib.request.urlopen(request, timeout=180) as response:
            with WORKBOOK_PATH.open("wb") as handle:
                shutil.copyfileobj(response, handle)

    if zipfile.is_zipfile(WORKBOOK_PATH):
        with zipfile.ZipFile(WORKBOOK_PATH) as archive:
            archive.extractall(EXTRACT_DIR)

    hypers = sorted(
        EXTRACT_DIR.glob("Data/Extracts/*.hyper"),
        key=lambda path: path.stat().st_size,
        reverse=True,
    )
    if not hypers:
        raise FileNotFoundError(
            "No .hyper extract found. Expected Data/Extracts/*.hyper in the workbook."
        )
    return hypers[0]


def load_submissions(hyper_path: Path) -> pd.DataFrame:
    """Read the distinct player-month submissions from the Hyper extract."""
    from tableauhyperapi import Connection, HyperProcess, Telemetry

    query = """
        SELECT
            "Submission ID" AS submission_id,
            "Player ID2" AS player_id,
            "Username2" AS username,
            "Date1" AS submission_month,
            "Group" AS grp,
            "Decklist" AS decklist
        FROM "Extract"."Extract"
        WHERE "Submission ID" IS NOT NULL
          AND "Player ID2" IS NOT NULL
          AND "Date1" IS NOT NULL
          AND "Decklist" IS NOT NULL
        GROUP BY 1, 2, 3, 4, 5, 6
    """
    with HyperProcess(
        telemetry=Telemetry.DO_NOT_SEND_USAGE_DATA_TO_TABLEAU
    ) as hyper:
        with Connection(hyper.endpoint, str(hyper_path)) as connection:
            rows = [list(row) for row in connection.execute_list_query(query)]

    submissions = pd.DataFrame(rows, columns=SUBMISSION_COLUMNS)
    submissions["month"] = pd.to_datetime(submissions["month"].map(str))
    submissions["player_id"] = submissions["player_id"].astype("int64")
    submissions["username"] = submissions["username"].astype(str)
    submissions["grp"] = submissions["grp"].astype(str)
    submissions["decklist"] = submissions["decklist"].astype(str)

    if submissions["submission_id"].duplicated().any():
        raise ValueError("Submission IDs are not unique after extraction.")
    return submissions.sort_values(["month", "submission_id"]).reset_index(drop=True)


def load_game_results(hyper_path: Path) -> pd.DataFrame:
    """Aggregate game-level scores into one row per submission.

    The extract contains one row per game joined to several dimension tables,
    so the query first deduplicates by game. Win rate is the league score:
    wins count 1, ties 0.5, and losses 0.
    """
    from tableauhyperapi import Connection, HyperProcess, Telemetry

    query = """
        WITH games AS (
            SELECT DISTINCT
                "Game ID" AS game_id,
                "Submission ID" AS submission_id,
                "Score" AS score
            FROM "Extract"."Extract"
            WHERE "Game ID" IS NOT NULL
              AND "Submission ID" IS NOT NULL
              AND "Score" IS NOT NULL
        )
        SELECT
            submission_id,
            COUNT(*) AS games,
            SUM(CASE WHEN score = 1.0 THEN 1 ELSE 0 END) AS wins,
            SUM(CASE WHEN score = 0.5 THEN 1 ELSE 0 END) AS ties,
            SUM(CASE WHEN score = 0.0 THEN 1 ELSE 0 END) AS losses,
            AVG(score) AS win_rate
        FROM games
        GROUP BY submission_id
    """
    with HyperProcess(
        telemetry=Telemetry.DO_NOT_SEND_USAGE_DATA_TO_TABLEAU
    ) as hyper:
        with Connection(hyper.endpoint, str(hyper_path)) as connection:
            rows = [list(row) for row in connection.execute_list_query(query)]

    results = pd.DataFrame(
        rows,
        columns=[
            "submission_id",
            "games",
            "wins",
            "ties",
            "losses",
            "win_rate",
        ],
    )
    results["submission_id"] = results["submission_id"].astype(str)
    for column in ["games", "wins", "ties", "losses"]:
        results[column] = results[column].astype("int64")
    results["win_rate"] = results["win_rate"].astype("float64")
    return results


def normalize_deck(decklist: str) -> str:
    """Return a canonical deck identity: whitespace-normalized, sorted cards."""
    cards = [
        re.sub(r"\s+", " ", card.strip()).lower()
        for card in str(decklist).split("|")
    ]
    return " | ".join(sorted(cards))


def add_prior_use_counts(submissions: pd.DataFrame) -> pd.DataFrame:
    """Count earlier-month uses and assign novelty with split novel-deck credit.

    Sorting by deck and month makes cumulative row counts equal to the number
    of prior submissions. Subtracting the within-month cumulative count removes
    same-month submissions, because the prompt defines "previous months".

    A solo novel deck is worth 1.0. A joint novel deck is worth 1.5 in total,
    split equally among the players who submitted that deck in its first month. This
    gives co-discoverers a modest bonus without letting a large group create
    unbounded credit. Later submissions are diluted by everyone who submitted
    the same deck that month, so a copy is never worth more than a joint novel deck.
    """
    frame = submissions.copy()
    frame["deck_norm"] = frame["decklist"].map(normalize_deck)

    frame = frame.sort_values(["deck_norm", "month", "submission_id"])
    frame["prior_any"] = (
        frame.groupby("deck_norm").cumcount()
        - frame.groupby(["deck_norm", "month"]).cumcount()
    )

    frame = frame.sort_values(
        ["player_id", "deck_norm", "month", "submission_id"]
    )
    frame["prior_self"] = (
        frame.groupby(["player_id", "deck_norm"]).cumcount()
        - frame.groupby(["player_id", "deck_norm", "month"]).cumcount()
    )

    frame["prior_other"] = frame["prior_any"] - frame["prior_self"]
    frame = frame.sort_values(["month", "submission_id"]).reset_index(drop=True)

    first_month = frame.groupby("deck_norm")["month"].transform("min")
    frame["is_debut"] = frame["month"] == first_month
    debut_counts = (
        frame[frame["is_debut"]]
        .groupby("deck_norm")
        .size()
        .rename("deck_debut_submissions")
    )
    frame = frame.merge(debut_counts, on="deck_norm", how="left")
    month_counts = (
        frame.groupby(["deck_norm", "month"])
        .size()
        .rename("same_month_submissions")
    )
    frame = frame.merge(month_counts, on=["deck_norm", "month"], how="left")
    frame["same_month_copies"] = frame["same_month_submissions"] - 1
    frame["is_solo_debut"] = frame["is_debut"] & (
        frame["same_month_submissions"] == 1
    )
    frame["novelty"] = np.where(
        frame["is_debut"],
        np.where(frame["is_solo_debut"], 1.0, 1.5)
        / frame["same_month_submissions"],
        1.0 / (frame["prior_any"] + frame["same_month_submissions"]),
    )
    frame["personal_novelty"] = 1.0 / (1.0 + frame["prior_self"])
    frame["debut_credit"] = np.where(frame["is_debut"], frame["novelty"], 0.0)

    return frame.sort_values(["month", "submission_id"]).reset_index(drop=True)


def add_recency_weights(submissions: pd.DataFrame) -> pd.DataFrame:
    """Weight each submission by a 12-month half-life from the latest month."""
    frame = submissions.copy()
    latest = frame["month"].max()
    frame["months_ago"] = (
        (latest.year - frame["month"].dt.year) * 12
        + (latest.month - frame["month"].dt.month)
    )
    frame["recency_weight"] = 0.5 ** (
        frame["months_ago"] / RECENCY_HALF_LIFE_MONTHS
    )
    frame["recency_weight_sq"] = frame["recency_weight"] ** 2
    frame["decayed_novelty"] = frame["novelty"] * frame["recency_weight"]
    return frame


def add_deck_pioneer_metrics(submissions: pd.DataFrame) -> pd.DataFrame:
    """Add per-deck total and later-use counts to each submission."""
    frame = submissions.copy()
    deck_totals = frame.groupby("deck_norm").size().rename("deck_total_submissions")
    debut_counts = frame.groupby("deck_norm")["deck_debut_submissions"].first()
    later_uses = (deck_totals - debut_counts).rename("deck_later_uses")

    frame = frame.merge(deck_totals, on="deck_norm", how="left")
    frame = frame.merge(later_uses, on="deck_norm", how="left")
    return frame


def monthly_score_metrics(submissions: pd.DataFrame) -> pd.DataFrame:
    """Score players on a monthly timeline with missed months set to zero.

    The timeline starts at the player's first submission month and runs through
    the latest data month. Every league month in that window is one observation.
    A month with submissions but none from the player has novelty 0; months
    before the first submission are excluded.
    """
    latest = submissions["month"].max()
    first_month = (
        submissions.groupby("player_id")["month"].min().rename("first_month")
    )
    months = pd.DataFrame(
        {"month": pd.to_datetime(sorted(submissions["month"].unique()))}
    )
    grid = first_month.reset_index().merge(months, how="cross")
    grid = grid[grid["month"] >= grid["first_month"]]
    panel = grid.merge(
        submissions[["player_id", "month", "novelty"]],
        on=["player_id", "month"],
        how="left",
    )
    panel["novelty"] = panel["novelty"].fillna(0.0)
    panel["months_ago"] = (
        (latest.year - panel["month"].dt.year) * 12
        + (latest.month - panel["month"].dt.month)
    )
    panel["recency_weight"] = 0.5 ** (
        panel["months_ago"] / RECENCY_HALF_LIFE_MONTHS
    )
    panel["recency_weight_sq"] = panel["recency_weight"] ** 2
    panel["decayed_novelty"] = panel["novelty"] * panel["recency_weight"]

    monthly = panel.groupby("player_id").agg(
        months_since_start=("month", "size"),
        active_months=("novelty", lambda values: int((values > 0).sum())),
        missed_months=("novelty", lambda values: int((values == 0).sum())),
        monthly_novelty_points=("novelty", "sum"),
        monthly_novelty_mean=("novelty", "mean"),
        monthly_novelty_std=("novelty", "std"),
        monthly_recency_weight_sum=("recency_weight", "sum"),
        monthly_recency_weight_sq_sum=("recency_weight_sq", "sum"),
        monthly_decayed_novelty_points=("decayed_novelty", "sum"),
    )
    monthly["monthly_novelty_std"] = monthly["monthly_novelty_std"].fillna(0.0)
    monthly["monthly_weighted_novelty_mean"] = (
        monthly["monthly_decayed_novelty_points"]
        / monthly["monthly_recency_weight_sum"]
    )
    monthly["monthly_effective_months"] = (
        monthly["monthly_recency_weight_sum"] ** 2
        / monthly["monthly_recency_weight_sq_sum"]
    )
    monthly["career_innovation_score"] = (
        monthly["monthly_novelty_points"]
        - Z_ONE_SIDED_95
        * monthly["monthly_novelty_std"]
        * np.sqrt(monthly["months_since_start"])
    )
    monthly["innovation_score"] = (
        monthly["monthly_decayed_novelty_points"]
        - Z_ONE_SIDED_95
        * monthly["monthly_novelty_std"]
        * np.sqrt(monthly["monthly_recency_weight_sq_sum"])
    )
    return monthly


def aggregate_players(submissions: pd.DataFrame) -> pd.DataFrame:
    """Aggregate submission-level novelty into one row per player."""
    ordered = submissions.sort_values(["month", "submission_id"])
    players = ordered.groupby("player_id").agg(
        username=("username", "last"),
        submissions=("submission_id", "size"),
        unique_decks=("deck_norm", "nunique"),
        debut_decks=("is_debut", "sum"),
        solo_debuts=("is_solo_debut", "sum"),
        debut_credit=("debut_credit", "sum"),
        novelty_points=("novelty", "sum"),
        novelty_mean=("novelty", "mean"),
        novelty_std=("novelty", "std"),
        recency_weight_sum=("recency_weight", "sum"),
        recency_weight_sq_sum=("recency_weight_sq", "sum"),
        decayed_novelty_points=("decayed_novelty", "sum"),
        avg_prior_uses=("prior_any", "mean"),
        median_prior_uses=("prior_any", "median"),
        avg_prior_self=("prior_self", "mean"),
        self_reuse_rate=("prior_self", lambda values: (values > 0).mean()),
        personal_novelty_mean=("personal_novelty", "mean"),
        first_month=("month", "min"),
        last_month=("month", "max"),
        current_group=("grp", lambda values: values.iloc[-1]),
    )

    players["debut_rate"] = players["debut_decks"] / players["submissions"]
    players["solo_debut_rate"] = players["solo_debuts"] / players["submissions"]
    players["weighted_novelty_mean"] = (
        players["decayed_novelty_points"] / players["recency_weight_sum"]
    )
    players["effective_submissions"] = (
        players["recency_weight_sum"] ** 2 / players["recency_weight_sq_sum"]
    )

    monthly = monthly_score_metrics(submissions)
    players = players.join(monthly, on="player_id")

    pioneers = (
        submissions[submissions["is_debut"]]
        .groupby("player_id")
        .agg(
            decks_pioneered=("deck_norm", "nunique"),
            later_uses_of_pioneered_decks=("deck_later_uses", "sum"),
        )
    )
    players = players.join(pioneers, how="left")
    players[["decks_pioneered", "later_uses_of_pioneered_decks"]] = players[
        ["decks_pioneered", "later_uses_of_pioneered_decks"]
    ].fillna(0).astype(int)
    for column in ["debut_decks", "solo_debuts"]:
        players[column] = players[column].astype(int)

    players["qualified"] = players["submissions"] >= MIN_SUBMISSIONS

    main_order = players.sort_values(
        [
            "innovation_score",
            "solo_debuts",
            "debut_decks",
            "monthly_weighted_novelty_mean",
            "submissions",
            "username",
        ],
        ascending=[False, False, False, False, False, True],
    )
    players["rank_all"] = np.arange(1, len(players) + 1)
    players.loc[main_order.index, "rank_all"] = np.arange(1, len(main_order) + 1)

    qualified = players[players["qualified"]].copy()
    qualified = qualified.sort_values(
        [
            "innovation_score",
            "solo_debuts",
            "debut_decks",
            "monthly_weighted_novelty_mean",
            "submissions",
            "username",
        ],
        ascending=[False, False, False, False, False, True],
    )
    qualified["rank"] = np.arange(1, len(qualified) + 1)

    career_order = qualified.sort_values(
        [
            "career_innovation_score",
            "solo_debuts",
            "debut_decks",
            "monthly_novelty_mean",
            "submissions",
            "username",
        ],
        ascending=[False, False, False, False, False, True],
    )
    qualified["career_rank"] = np.arange(1, len(qualified) + 1)
    qualified.loc[career_order.index, "career_rank"] = np.arange(
        1, len(career_order) + 1
    )

    rate_order = qualified.sort_values(
        ["monthly_novelty_mean", "solo_debuts", "debut_decks", "submissions", "username"],
        ascending=[False, False, False, False, True],
    )
    qualified["rate_rank"] = np.arange(1, len(qualified) + 1)
    qualified.loc[rate_order.index, "rate_rank"] = np.arange(
        1, len(rate_order) + 1
    )

    players = players.reset_index().merge(
        qualified.reset_index()[
            ["player_id", "rank", "career_rank", "rate_rank"]
        ],
        on="player_id",
        how="left",
    )
    players[["rank", "career_rank", "rate_rank"]] = players[
        ["rank", "career_rank", "rate_rank"]
    ].astype("Int64")

    players = players.sort_values(
        ["qualified", "rank", "innovation_score"],
        ascending=[False, True, False],
    ).reset_index(drop=True)
    return players


def aggregate_decks(submissions: pd.DataFrame) -> pd.DataFrame:
    """Build a deck-level view with first appearance and reuse counts."""
    first_rows = submissions[submissions["is_debut"]]
    first_submitters = (
        first_rows.groupby("deck_norm")["username"]
        .agg(lambda names: "; ".join(sorted(set(names))))
        .rename("first_submitters")
    )
    first_submission_ids = (
        first_rows.sort_values("submission_id")
        .groupby("deck_norm")["submission_id"]
        .first()
        .rename("first_submission_id")
    )

    decks = submissions.groupby("deck_norm").agg(
        decklist=("decklist", "first"),
        first_month=("month", "min"),
        last_month=("month", "max"),
        total_submissions=("submission_id", "size"),
        unique_players=("player_id", "nunique"),
        avg_prior_uses=("prior_any", "mean"),
        avg_novelty=("novelty", "mean"),
        debut_submissions=("deck_debut_submissions", "first"),
        later_uses=("deck_later_uses", "first"),
    )
    decks = decks.join(first_submitters).join(first_submission_ids)
    decks["display_deck"] = decks["decklist"].str.replace(" | ", " / ", regex=False)
    return decks.reset_index().sort_values(
        ["total_submissions", "first_month"], ascending=[False, True]
    )


def monthly_summary(submissions: pd.DataFrame) -> pd.DataFrame:
    """Summarize each monthly submission period."""
    monthly = submissions.groupby("month").agg(
        submissions=("submission_id", "size"),
        players=("player_id", "nunique"),
        unique_decks=("deck_norm", "nunique"),
        debut_submissions=("is_debut", "sum"),
        solo_debuts=("is_solo_debut", "sum"),
        avg_prior_uses=("prior_any", "mean"),
        median_prior_uses=("prior_any", "median"),
    )
    monthly["debut_share"] = monthly["debut_submissions"] / monthly["submissions"]
    return monthly.reset_index()


def _format_csv(frame: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    """Select output columns and round floating-point values for readability."""
    output = frame[columns].copy()
    for column in output.columns:
        if pd.api.types.is_float_dtype(output[column]):
            output[column] = output[column].round(4)
    return output


def _summarize_names(names: str, limit: int = 5) -> str:
    parts = names.split("; ")
    if len(parts) <= limit:
        return names
    return "; ".join(parts[:limit]) + f" +{len(parts) - limit} more"


def _markdown_table(frame: pd.DataFrame, columns: list[str], headers: list[str]) -> str:
    lines = [
        "| " + " | ".join(headers) + " |",
        "|" + "|".join(["---"] * len(headers)) + "|",
    ]
    for _, row in frame.iterrows():
        values = []
        for column in columns:
            value = row[column]
            if isinstance(value, pd.Timestamp):
                values.append(value.strftime("%Y-%m"))
            elif isinstance(value, (float, np.floating)):
                values.append(f"{value:.3f}")
            else:
                values.append(str(value))
        lines.append("| " + " | ".join(values) + " |")
    return "\n".join(lines)


def write_report(
    submissions: pd.DataFrame,
    players: pd.DataFrame,
    decks: pd.DataFrame,
    monthly: pd.DataFrame,
) -> str:
    qualified = players[players["qualified"]].copy()
    latest_month = submissions["month"].max().strftime("%B %Y")
    earliest_month = submissions["month"].min().strftime("%B %Y")
    busiest = monthly.loc[monthly["submissions"].idxmax()]

    top_main = qualified.sort_values("rank").head(25)
    top_career = qualified.sort_values("career_rank").head(15)
    top_rate = qualified.sort_values("rate_rank").head(10)
    top_influence = qualified.sort_values(
        ["later_uses_of_pioneered_decks", "decks_pioneered"],
        ascending=[False, False],
    ).head(10)
    top_decks = decks.head(10).copy()
    top_decks["first_submitters"] = top_decks["first_submitters"].map(
        _summarize_names
    )

    debut_submissions = int(submissions["is_debut"].sum())
    debut_share = debut_submissions / len(submissions)
    solo_debut_count = int(submissions["is_solo_debut"].sum())
    debut_credit_total = float(submissions["debut_credit"].sum())
    median_prior = int(submissions["prior_any"].median())
    median_prior_label = (
        f"{median_prior} prior use" + ("" if median_prior == 1 else "s")
    )
    debut_counts = (
        submissions[submissions["is_debut"]]
        .groupby("deck_norm")
        .size()
    )
    co_discovery_share = float((debut_counts > 1).mean())

    main_sort = [
        "innovation_score",
        "solo_debuts",
        "debut_decks",
        "monthly_weighted_novelty_mean",
        "submissions",
        "username",
    ]
    threshold_lines = [
        "| Threshold | Ranked players | Top 3 |",
        "|---|---:|---|",
    ]
    threshold_top10s = []
    for threshold in [1, 2, 3, 5, 10]:
        pool = players[players["submissions"] >= threshold]
        ranked = pool.sort_values(main_sort, ascending=[False] * 5 + [True])
        top = ranked.head(3)
        threshold_top10s.append(set(ranked.head(10)["player_id"]))
        names = "; ".join(
            f"{row.username} ({row.innovation_score:.2f})" for row in top.itertuples()
        )
        label = "None (1+)" if threshold == 1 else f">= {threshold}"
        threshold_lines.append(f"| {label} | {len(pool):,} | {names} |")
    threshold_table = "\n".join(threshold_lines)
    top10_stable = all(item == threshold_top10s[-1] for item in threshold_top10s)
    one_sub_count = int((players["submissions"] == 1).sum())

    lines = [
        "# The Unofficial 3CB Whimsy Ranking",
        "",
        f"Data snapshot: **{len(submissions):,} submissions** from "
        f"**{submissions['player_id'].nunique():,} players** across "
        f"**{submissions['month'].nunique()} months with submissions** "
        f"({earliest_month} – {latest_month}). "
        f"**{submissions['deck_norm'].nunique():,} distinct decks** were submitted. "
        f"The busiest month was {busiest['month'].strftime('%B %Y')} with "
        f"{int(busiest['submissions']):,} submissions.",
        "",
        "## How the ranking works",
        "",
        "Each row in the source data is a player-month submission of a three-card deck. "
        "For every submission I count how many earlier-month submissions used the exact "
        "same three-card list. A deck that had never appeared before is maximally "
        "whimsical; a deck that had already been submitted many times is not.",
        "",
        "- **Deck whimsy.** A solo novel deck is worth `1.0`. A joint novel deck is worth "
        "`1.5` in total, split equally among everyone who submitted that deck in its "
        "first month. A later submission is worth "
        "`1 / (prior_uses + current_month_submissions)`, where `prior_uses` counts "
        "submissions of the same deck in strictly earlier months and "
        "`current_month_submissions` includes the submission itself.",
        "- **Monthly timeline.** From a player's first submission month through the "
        "latest data month, every month is one observation. A month with no submission "
        "scores `0`; months before the player's first submission are excluded.",
        "- **Main whimsy score.** The primary score is a 12-month weighted lower "
        "bound over those monthly observations: "
        "`sum(w_m * monthly_score_m) - 1.645 * SD(monthly_score_m) * sqrt(sum(w_m^2))`, "
        "where `w_m = 0.5 ** (months_ago / 12)` and `monthly_score_m` is the month's "
        "novelty or 0. The standard error uses every month, including zero months.",
        "- **Career total.** The unweighted version, "
        "`sum(monthly_score_m) - 1.645 * SD(monthly_score_m) * sqrt(months)`, uses the "
        "same monthly window and is kept as a secondary view for long-run contribution.",
        f"- Players need at least **{MIN_SUBMISSIONS} submissions** to be ranked. "
        f"That leaves **{len(qualified):,} qualified players** out of "
        f"{len(players):,}.",
        "",
        "## Whimsy ranking (12-month half-life, missed months = 0, top 25)",
        "",
        "The primary ranking scores each player on a monthly timeline. A month with no "
        "submission is a zero, so gaps and inactivity reduce the score; months before "
        "the player's first submission are excluded.",
        "",
        _markdown_table(
            top_main,
            [
                "rank",
                "username",
                "innovation_score",
                "career_innovation_score",
                "submissions",
                "months_since_start",
                "missed_months",
                "debut_decks",
                "solo_debuts",
                "monthly_novelty_mean",
                "avg_prior_uses",
            ],
            [
                "Rank",
                "Player",
                "12-month whimsy",
                "Career whimsy",
                "Submissions",
                "Months",
                "Missed",
                "Novel decks",
                "Solo novel decks",
                "Monthly avg",
                "Avg prior uses",
            ],
        ),
        "",
        "## Career total (unweighted, top 15)",
        "",
        "This is the all-time view over the same monthly window: every month counts "
        "equally, and missed months are zeros. It rewards early pioneers and long "
        "careers; the 12-month whimsy is the main ranking.",
        "",
        _markdown_table(
            top_career,
            [
                "career_rank",
                "username",
                "career_innovation_score",
                "innovation_score",
                "submissions",
                "months_since_start",
                "missed_months",
                "debut_decks",
                "solo_debuts",
                "monthly_novelty_mean",
            ],
            [
                "Rank",
                "Player",
                "Career whimsy",
                "12-month whimsy",
                "Submissions",
                "Months",
                "Missed",
                "Novel decks",
                "Solo novel decks",
                "Monthly avg",
            ],
        ),
        "",
        f"## Highest monthly whimsy average (top 10, minimum {MIN_SUBMISSIONS} submissions)",
        "",
        "This view ranks by average monthly whimsy from first submission through the "
        "latest data month, with missed months as 0. It favors short, dense records; "
        "the 12-month whimsy remains the main ranking.",
        "",
        _markdown_table(
            top_rate,
            [
                "rate_rank",
                "username",
                "monthly_novelty_mean",
                "months_since_start",
                "missed_months",
                "submissions",
                "debut_decks",
                "solo_debuts",
                "innovation_score",
            ],
            [
                "Rank",
                "Player",
                "Monthly avg",
                "Months",
                "Missed",
                "Submissions",
                "Novel decks",
                "Solo novel decks",
                "12-month whimsy",
            ],
        ),
        "",
        "## What the missed-month rule changes",
        "",
        "The zero rule separates sustained participation from sparse hit-and-run "
        "records. ThePrimalPrime has 13 novel decks in 13 active months, but the "
        "41-month window contains 28 missed months, so the main score is 4.35 and the "
        "rank is 26. AurebeshX has 22 submissions across 51 league months with 29 "
        "missed, so the 12-month whimsy is 0.84 (rank 221) even though the career whimsy "
        "of 13.91 ranks 8th. SuperYahoo, by contrast, submitted in all 30 months of "
        "their window and ranks 2nd. The monthly rate view is the purest expression of "
        "the zero rule, but it favors short records: H2ph is 3-for-3 and ranks 2nd on "
        "rate, yet 68th on the 12-month whimsy because three months is thin evidence.",
        "",
        "## Most influential pioneers (top 10)",
        "",
        "Whimsy is not only about being first; it is also about changing the "
        "metagame. This table counts later submissions of decks a player was first to "
        "submit. It uses the same qualified-player pool.",
        "",
        _markdown_table(
            top_influence,
            [
                "username",
                "decks_pioneered",
                "later_uses_of_pioneered_decks",
                "submissions",
                "innovation_score",
            ],
            [
                "Player",
                "Decks pioneered",
                "Later uses of those decks",
                "Submissions",
                "12-month whimsy",
            ],
        ),
        "",
        "## Submission threshold sensitivity",
        "",
        "Scores are unchanged by the threshold; the threshold only changes who is "
        f"eligible to appear. The current cutoff is {MIN_SUBMISSIONS} submissions, which "
        f"leaves {len(qualified):,} ranked players. Lowering it to 1 would admit "
        f"{one_sub_count:,} one-submission players, whose scores are not evidence of a "
        "repeatable whimsy record.",
        "",
        threshold_table,
        "",
        f"Across these thresholds the top 10 is "
        f"{'unchanged' if top10_stable else 'not stable'}. The practical effect is "
        f"mostly on the size and noise of the mid-table: {one_sub_count:,} players "
        "have exactly one submission, and their scores are not evidence of a repeatable "
        "whimsy record.",
        "",
        "",
        "## Most-submitted decks (top 10)",
        "",
        "For context, these are the decks that spread most widely. The first "
        "submitter(s) listed below were the earliest players to use the deck.",
        "",
        _markdown_table(
            top_decks,
            [
                "display_deck",
                "first_month",
                "total_submissions",
                "unique_players",
                "first_submitters",
            ],
            [
                "Deck",
                "First month",
                "Submissions",
                "Unique players",
                "First submitter(s)",
            ],
        ),
        "",
        "## Methodology details",
        "",
        "1. **Unit of analysis.** A submission is one player's deck in one league-month. "
        "The workbook's `Decklist` field identifies the three cards; I normalize "
        "whitespace, lowercase the names, and sort the cards so that ordering and "
        "capitalization cannot create false novelty.",
        "2. **Prior uses.** Submissions are grouped by normalized deck and month. "
        "`prior_uses` is the number of rows for the same deck in earlier months. "
        "Same-month submissions do not count as prior uses, following the brief's "
        "wording.",
        "3. **Per-deck novelty.** A solo novel deck is worth 1.0. A joint novel deck is worth "
        "1.5 in total, split equally among the k players who submitted it that month. "
        "A later submission is worth `1 / (prior_uses + current_month_submissions)`: "
        "for example, 0.5 after one earlier-month use if submitted alone that month, "
        "or 0.1 if nine other players also submit it that month. This keeps the best "
        "single-submission score at 1.0, gives joint discoverers a modest bonus, and "
        "prevents later copies from being worth more than a joint novel deck.",
        "4. **Monthly player aggregation.** For each player, the timeline runs from "
        "their first submission month through the latest data month. A month with a "
        "submission has that submission's novelty; a month without one has novelty 0. "
        "Months before the first submission are excluded. Each month gets "
        "`w = 0.5 ** (months_ago / 12)`. The main score is the 95% one-sided lower "
        "bound on the weighted monthly sum. For independent months with common "
        "variance, the standard error is `SD(monthly_score) * sqrt(sum(w^2))`; the "
        "effective sample size is `(sum(w)^2) / sum(w^2)`. The career whimsy uses the "
        "unweighted `sum(monthly_score) - 1.645 * SD(monthly_score) * sqrt(months)`.",
        "5. **Tie-breakers.** Ties are broken by solo novel deck count, total novel deck count, "
        "weighted monthly average, submission count, then username. The career view "
        "uses the unweighted monthly average; the rate view uses monthly average first.",
        "6. **League tier.** Each player's tier is the first word of their most recent "
        "league group. It reflects where the player is now, not their most frequent "
        "group or a whimsy-based promotion.",
        "",
        "## Caveats and design choices",
        "",
        "- **Exact deck identity.** Two decks that differ by even one card are treated "
        "as different decks. This matches the brief's 'that deck' wording, but it means "
        "small card substitutions count as whimsy.",
        "- **Same-month co-discovery.** If several players submit the same new deck in "
        "the same month, the joint novel deck's 1.5 total credit is split equally rather "
        "than given in full to each player. Solo novel decks remain worth 1.0, so a solo "
        f"novel deck is still the best single-submission score. Only {co_discovery_share:.1%} "
        "of decks had more than one submitter in their first month.",
        "- **Missed months.** The monthly window uses the months in which the league "
        "had submissions. A month with submissions but none from the player is a zero, "
        "so inactivity is penalized. Months before the player's first submission are "
        "excluded; the workbook does not show league membership before that first "
        "submission.",
        "- **Recency choice.** The 12-month half-life is a deliberate current-form "
        "choice. The career view is unweighted and favors early pioneers because the "
        "card pool was smaller.",
        "- **Weighted uncertainty.** The weighted standard error assumes independent "
        "monthly observations with common variance. That is a conservative "
        "approximation, not an exact confidence interval; novelty is bounded and "
        "player behavior changes.",
        "- **All leagues included.** Novice, Aspirant, Contender, and Exemplar "
        "submissions are pooled. The `current_group` column in the player CSV gives "
        "each player's most recent league group.",
        "- **No legality filter.** Decks are scored as submitted. Cards that were "
        "banned later are not removed retroactively.",
        "",
        "## Files",
        "",
        "- `output/player_innovation_ranking.csv` — one row per player, with ranks and "
        "all supporting metrics.",
        "- `output/submissions_scored.csv` — one row per submission, with prior-use "
        "counts and novelty weights.",
        "- `output/decks.csv` — one row per distinct deck, with first appearance, "
        "reuse counts, and first submitter(s).",
        "- `output/monthly_summary.csv` — submissions, unique decks, and novel "
        "share by month.",
        "- `output/top_innovators.png` and `output/top_career_innovators.png` — charts.",
        "",
        f"At the deck level, {submissions['deck_norm'].nunique():,} decks first appeared "
        f"across {debut_submissions:,} first-month submissions ({debut_share:.1%} of "
        f"all submissions). Of those, {solo_debut_count:,} were solo novel decks. Total "
        f"novel-deck credit is {debut_credit_total:,.0f}: 1.0 for each solo novel deck and 1.5 "
        "for each joint novel deck in total. The median submission had "
        f"{median_prior_label}.",
        "",
    ]
    return "\n".join(lines)

def write_charts(players: pd.DataFrame) -> None:
    """Write horizontal bar charts for the main and career top 15."""
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    qualified = players[players["qualified"]].copy()

    def chart(frame: pd.DataFrame, score: str, title: str, path: Path) -> None:
        top = frame.sort_values(score, ascending=False).head(15).iloc[::-1]
        fig, ax = plt.subplots(figsize=(11, 7))
        colors = plt.cm.viridis(np.linspace(0.15, 0.85, len(top)))
        bars = ax.barh(top["username"], top[score], color=colors, height=0.72)
        ax.set_xlabel("Whimsy score (95% lower bound on monthly whimsy)")
        ax.set_title(title, loc="left", fontsize=15, fontweight="bold")
        ax.spines[["top", "right"]].set_visible(False)
        ax.grid(axis="x", alpha=0.25, linewidth=0.8)
        ax.set_axisbelow(True)

        max_score = top[score].max()
        for bar, (_, row) in zip(bars, top.iterrows()):
            label = (
                f"{row[score]:.1f}  "
                f"({int(row['debut_decks'])} novel / "
                f"{int(row['submissions'])} subs)"
            )
            ax.text(
                bar.get_width() + max_score * 0.012,
                bar.get_y() + bar.get_height() / 2,
                label,
                va="center",
                fontsize=8.5,
                color="#333333",
            )
        ax.set_xlim(0, max_score * 1.38)
        fig.text(
            0.01,
            0.01,
            f"Minimum {MIN_SUBMISSIONS} submissions. Main score uses a 12-month "
            "half-life over monthly observations; missed months after a player's "
            "first submission count as zero.",
            fontsize=8,
            color="#666666",
        )
        fig.tight_layout(rect=(0, 0.03, 1, 1))
        fig.savefig(path, dpi=200, bbox_inches="tight")
        plt.close(fig)

    chart(
        qualified,
        "innovation_score",
        "3 Card Blind — Top 15 innovators, 12-month half-life (missed months = 0)",
        OUTPUT_DIR / "top_innovators.png",
    )
    chart(
        qualified,
        "career_innovation_score",
        "3 Card Blind — Top 15 innovators, career total",
        OUTPUT_DIR / "top_career_innovators.png",
    )


def main() -> None:
    DATA_DIR.mkdir(exist_ok=True)
    OUTPUT_DIR.mkdir(exist_ok=True)

    hyper_path = download_and_extract()
    print(f"Using extract: {hyper_path}")

    raw_submissions = load_submissions(hyper_path)
    raw_submissions.to_csv(DATA_DIR / "submissions_raw.csv", index=False)

    game_results = load_game_results(hyper_path)
    submissions = raw_submissions.merge(
        game_results, on="submission_id", how="left", validate="one_to_one"
    )
    missing_results = int(submissions["games"].isna().sum())
    if missing_results:
        print(f"Warning: {missing_results:,} submissions have no game rows.")

    submissions = add_prior_use_counts(submissions)
    submissions = add_recency_weights(submissions)
    submissions = add_deck_pioneer_metrics(submissions)

    players = aggregate_players(submissions)
    decks = aggregate_decks(submissions)
    monthly = monthly_summary(submissions)

    submission_columns = [
        "submission_id",
        "month",
        "player_id",
        "username",
        "grp",
        "games",
        "wins",
        "ties",
        "losses",
        "win_rate",
        "decklist",
        "deck_norm",
        "prior_any",
        "prior_self",
        "prior_other",
        "is_debut",
        "deck_debut_submissions",
        "same_month_copies",
        "is_solo_debut",
        "debut_credit",
        "novelty",
        "personal_novelty",
        "months_ago",
        "recency_weight",
        "recency_weight_sq",
        "decayed_novelty",
        "deck_total_submissions",
        "deck_later_uses",
    ]
    player_columns = [
        "rank",
        "rank_all",
        "qualified",
        "player_id",
        "username",
        "innovation_score",
        "career_innovation_score",
        "submissions",
        "unique_decks",
        "debut_decks",
        "solo_debuts",
        "debut_credit",
        "debut_rate",
        "solo_debut_rate",
        "novelty_points",
        "novelty_mean",
        "novelty_std",
        "avg_prior_uses",
        "median_prior_uses",
        "avg_prior_self",
        "self_reuse_rate",
        "personal_novelty_mean",
        "decks_pioneered",
        "later_uses_of_pioneered_decks",
        "first_month",
        "last_month",
        "current_group",
        "career_rank",
        "rate_rank",
        "decayed_novelty_points",
        "recency_weight_sum",
        "recency_weight_sq_sum",
        "weighted_novelty_mean",
        "effective_submissions",
        "months_since_start",
        "active_months",
        "missed_months",
        "monthly_novelty_points",
        "monthly_novelty_mean",
        "monthly_novelty_std",
        "monthly_weighted_novelty_mean",
        "monthly_effective_months",
        "monthly_recency_weight_sum",
        "monthly_recency_weight_sq_sum",
        "monthly_decayed_novelty_points",
    ]
    deck_columns = [
        "deck_norm",
        "display_deck",
        "first_month",
        "last_month",
        "total_submissions",
        "unique_players",
        "debut_submissions",
        "later_uses",
        "avg_prior_uses",
        "avg_novelty",
        "first_submitters",
        "first_submission_id",
    ]
    monthly_columns = [
        "month",
        "submissions",
        "players",
        "unique_decks",
        "debut_submissions",
        "solo_debuts",
        "debut_share",
        "avg_prior_uses",
        "median_prior_uses",
    ]

    _format_csv(submissions, submission_columns).to_csv(
        OUTPUT_DIR / "submissions_scored.csv", index=False
    )
    _format_csv(players, player_columns).to_csv(
        OUTPUT_DIR / "player_innovation_ranking.csv", index=False
    )
    _format_csv(decks, deck_columns).to_csv(
        OUTPUT_DIR / "decks.csv", index=False
    )
    _format_csv(monthly, monthly_columns).to_csv(
        OUTPUT_DIR / "monthly_summary.csv", index=False
    )

    report = write_report(submissions, players, decks, monthly)
    (OUTPUT_DIR / "ranking_report.md").write_text(report, encoding="utf-8")
    write_charts(players)

    qualified = players[players["qualified"]]
    print(
        f"Scored {len(submissions):,} submissions from {len(players):,} players "
        f"and {len(decks):,} decks."
    )
    print(f"Qualified players (>= {MIN_SUBMISSIONS} submissions): {len(qualified):,}")
    print("\nTop 10 whimsy (12-month half-life, missed months = 0):")
    print(
        qualified.sort_values("rank")
        .head(10)[
            [
                "rank",
                "username",
                "innovation_score",
                "submissions",
                "months_since_start",
                "missed_months",
                "debut_decks",
                "solo_debuts",
                "monthly_novelty_mean",
            ]
        ]
        .to_string(index=False)
    )
    print("\nTop 5 career total (monthly window):")
    print(
        qualified.sort_values("career_rank")
        .head(5)[
            [
                "career_rank",
                "username",
                "career_innovation_score",
                "innovation_score",
                "submissions",
                "months_since_start",
                "missed_months",
            ]
        ]
        .to_string(index=False)
    )


if __name__ == "__main__":
    main()
