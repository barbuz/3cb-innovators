#!/usr/bin/env python3
"""Build a player innovation ranking for the 3 Card Blind Tableau workbook.

A submission is one player's three-card deck in one league-month. A deck is
considered innovative when few earlier-month submissions used the exact same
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


def normalize_deck(decklist: str) -> str:
    """Return a canonical deck identity: whitespace-normalized, sorted cards."""
    cards = [
        re.sub(r"\s+", " ", card.strip()).lower()
        for card in str(decklist).split("|")
    ]
    return " | ".join(sorted(cards))


def add_prior_use_counts(submissions: pd.DataFrame) -> pd.DataFrame:
    """Count earlier-month uses and assign novelty with split debut credit.

    Sorting by deck and month makes cumulative row counts equal to the number
    of prior submissions. Subtracting the within-month cumulative count removes
    same-month submissions, because the prompt defines "previous months".

    A solo debut is worth 1.0. A joint debut is worth 1.5 in total, split
    equally among the players who submitted that deck in its debut month. This
    gives co-discoverers a modest bonus without letting a large group create
    unbounded credit. Later submissions are diluted by everyone who submitted
    the same deck that month, so a copy is never worth more than a joint debut.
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

    # Empirical Bayes rate: shrink each player's weighted rate toward the global
    # weighted mean. The prior strength is in effective-submission units.
    player_rate = players["weighted_novelty_mean"]
    weighted_sq_dev = pd.DataFrame(
        {
            "player_id": submissions["player_id"],
            "value": submissions["recency_weight"]
            * (submissions["novelty"] - submissions["player_id"].map(player_rate)) ** 2,
        }
    )
    players["weighted_sq_dev_sum"] = weighted_sq_dev.groupby("player_id")["value"].sum()

    qualified_mask = players["submissions"] >= MIN_SUBMISSIONS
    variance_denominator = (
        players["recency_weight_sum"]
        - players["recency_weight_sq_sum"] / players["recency_weight_sum"]
    )
    within_variance = (
        players.loc[qualified_mask, "weighted_sq_dev_sum"].sum()
        / variance_denominator[qualified_mask].sum()
    )
    prior_mean = (
        players["decayed_novelty_points"].sum() / players["recency_weight_sum"].sum()
    )
    qualified_players = players[qualified_mask]
    mean_sq_dev = (
        (qualified_players["weighted_novelty_mean"] - prior_mean) ** 2
    ).mean()
    mean_inv_effective = (1.0 / qualified_players["effective_submissions"]).mean()
    if mean_inv_effective < 1.0:
        between_variance = max(
            0.0,
            (mean_sq_dev - prior_mean * (1.0 - prior_mean) * mean_inv_effective)
            / (1.0 - mean_inv_effective),
        )
    else:
        between_variance = 0.0
    if between_variance > 0:
        prior_strength = prior_mean * (1.0 - prior_mean) / between_variance - 1.0
    else:
        prior_strength = 100.0
    prior_strength = max(0.0, min(100.0, float(prior_strength)))
    players["prior_mean"] = prior_mean
    players["prior_strength"] = prior_strength
    players["within_variance"] = within_variance
    players["between_variance"] = between_variance
    players["smoothed_rate"] = (
        players["decayed_novelty_points"] + prior_mean * prior_strength
    ) / (players["recency_weight_sum"] + prior_strength)

    # Career total: the original unweighted lower bound, kept as a secondary view.
    players["career_innovation_score"] = (
        players["novelty_points"]
        - Z_ONE_SIDED_95
        * players["novelty_std"].fillna(0.0)
        * np.sqrt(players["submissions"])
    )

    # Conservative score: 12-month weighted total with the correct standard error
    # for a weighted sum, sqrt(sum(w^2)) * SD(x), rather than sqrt(n) * SD(w*x).
    players["conservative_score"] = (
        players["decayed_novelty_points"]
        - Z_ONE_SIDED_95
        * players["novelty_std"].fillna(0.0)
        * np.sqrt(players["recency_weight_sq_sum"])
    )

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
            "smoothed_rate",
            "solo_debuts",
            "debut_decks",
            "submissions",
            "username",
        ],
        ascending=[False, False, False, False, True],
    )
    players["rank_all"] = np.arange(1, len(players) + 1)
    players.loc[main_order.index, "rank_all"] = np.arange(1, len(main_order) + 1)

    qualified = players[players["qualified"]].copy()
    qualified = qualified.sort_values(
        [
            "smoothed_rate",
            "solo_debuts",
            "debut_decks",
            "submissions",
            "username",
        ],
        ascending=[False, False, False, False, True],
    )
    qualified["rank"] = np.arange(1, len(qualified) + 1)

    conservative_order = qualified.sort_values(
        [
            "conservative_score",
            "solo_debuts",
            "debut_decks",
            "weighted_novelty_mean",
            "submissions",
            "username",
        ],
        ascending=[False, False, False, False, False, True],
    )
    qualified["conservative_rank"] = np.arange(1, len(qualified) + 1)
    qualified.loc[conservative_order.index, "conservative_rank"] = np.arange(
        1, len(conservative_order) + 1
    )

    career_order = qualified.sort_values(
        [
            "career_innovation_score",
            "solo_debuts",
            "debut_decks",
            "novelty_mean",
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
        ["novelty_mean", "solo_debuts", "debut_decks", "submissions", "username"],
        ascending=[False, False, False, False, True],
    )
    qualified["rate_rank"] = np.arange(1, len(qualified) + 1)
    qualified.loc[rate_order.index, "rate_rank"] = np.arange(
        1, len(rate_order) + 1
    )

    players = players.reset_index().merge(
        qualified.reset_index()[
            [
                "player_id",
                "rank",
                "conservative_rank",
                "career_rank",
                "rate_rank",
            ]
        ],
        on="player_id",
        how="left",
    )
    players[["rank", "conservative_rank", "career_rank", "rate_rank"]] = players[
        ["rank", "conservative_rank", "career_rank", "rate_rank"]
    ].astype("Int64")

    players = players.sort_values(
        ["qualified", "rank", "smoothed_rate"],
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
    top_conservative = qualified.sort_values("conservative_rank").head(10)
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
        "smoothed_rate",
        "solo_debuts",
        "debut_decks",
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
        ranked = pool.sort_values(main_sort, ascending=[False] * 4 + [True])
        top = ranked.head(3)
        threshold_top10s.append(set(ranked.head(10)["player_id"]))
        names = "; ".join(
            f"{row.username} ({row.smoothed_rate:.3f})" for row in top.itertuples()
        )
        label = "None (1+)" if threshold == 1 else f">= {threshold}"
        threshold_lines.append(f"| {label} | {len(pool):,} | {names} |")
    threshold_table = "\n".join(threshold_lines)
    top10_stable = all(item == threshold_top10s[-1] for item in threshold_top10s)
    one_sub_count = int((players["submissions"] == 1).sum())
    prior_mean = float(players["prior_mean"].iloc[0])
    prior_strength = float(players["prior_strength"].iloc[0])
    within_variance = float(players["within_variance"].iloc[0])
    between_variance = float(players["between_variance"].iloc[0])
    main_top25 = set(qualified.nsmallest(25, "rank")["player_id"])
    conservative_top25 = set(
        qualified.nsmallest(25, "conservative_rank")["player_id"]
    )
    top25_overlap = len(main_top25 & conservative_top25)

    lines = [
        "# 3 Card Blind — Player Innovation Ranking",
        "",
        f"Data snapshot: **{len(submissions):,} submissions** from "
        f"**{submissions['player_id'].nunique():,} players** across "
        f"**{submissions['month'].nunique()} monthly periods** "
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
        "innovative; a deck that had already been submitted many times is not.",
        "",
        "- **Deck novelty.** A solo debut is worth `1.0`. A joint debut is worth "
        "`1.5` in total, split equally among everyone who submitted that deck in its "
        "debut month. A later submission is worth "
        "`1 / (prior_uses + current_month_submissions)`, where `prior_uses` counts "
        "submissions of the same deck in strictly earlier months and "
        "`current_month_submissions` includes the submission itself.",
        "- **Primary score: smoothed novelty rate.** Each player gets a 12-month "
        "weighted novelty rate, `sum(w_i * novelty_i) / sum(w_i)`, where "
        "`w_i = 0.5 ** (months_ago / 12)`. That rate is shrunk toward the global "
        "weighted mean using an empirical Bayes prior. The prior strength is estimated "
        "from the between-player variance after subtracting expected sampling noise, "
        "so small samples are pulled toward the average instead of being treated as "
        "proven extremes.",
        "- **Conservative score.** The previous lower bound, "
        "`sum(w_i * novelty_i) - 1.645 * SD(novelty) * sqrt(sum(w_i^2))`, is kept as a "
        "secondary view. It measures accumulated weighted novelty, not a rate, so it "
        "can be negative for low-volume players.",
        "- **Career total.** The unweighted lower bound, "
        "`sum(novelty) - 1.645 * SD(novelty) * sqrt(submissions)`, is kept as a "
        "secondary view for long-run contribution.",
        f"- Players need at least **{MIN_SUBMISSIONS} submissions** to be ranked. "
        f"That leaves **{len(qualified):,} qualified players** out of "
        f"{len(players):,}.",
        "",
        "## Smoothed innovation rate (12-month half-life, top 25)",
        "",
        "The primary ranking estimates each player's underlying novelty rate. It uses "
        "a 12-month half-life and empirical Bayes shrinkage toward the global weighted "
        "mean. A player with many independent first discoveries rises; a player with a "
        "small, lucky sample is pulled back toward the average.",
        "",
        f"The fitted prior mean is **{prior_mean:.3f}**, the prior strength is "
        f"**{prior_strength:.2f} effective submissions**, the pooled within-player "
        f"variance is **{within_variance:.3f}**, and the estimated between-player "
        f"variance is **{between_variance:.3f}**.",
        "",
        _markdown_table(
            top_main,
            [
                "rank",
                "username",
                "smoothed_rate",
                "weighted_novelty_mean",
                "conservative_score",
                "submissions",
                "debut_decks",
                "solo_debuts",
                "avg_prior_uses",
                "effective_submissions",
            ],
            [
                "Rank",
                "Player",
                "Smoothed rate",
                "Raw weighted rate",
                "Conservative",
                "Submissions",
                "Debut decks",
                "Solo debuts",
                "Avg prior uses",
                "Effective subs",
            ],
        ),
        "",
        f"The smoothed-rate top 25 and the conservative-score top 25 overlap on "
        f"**{top25_overlap} players**. The two metrics answer different questions: the "
        "smoothed rate asks how often a player finds something new; the conservative "
        "score asks how much weighted novelty they accumulated.",
        "",
        "## Conservative lower bound (top 10)",
        "",
        "This is the previous primary score, retained for comparison. It is a lower "
        "bound on a weighted total, so it rewards volume and can go negative for "
        "players with few submissions.",
        "",
        _markdown_table(
            top_conservative,
            [
                "conservative_rank",
                "username",
                "conservative_score",
                "smoothed_rate",
                "submissions",
                "debut_decks",
                "solo_debuts",
            ],
            [
                "Rank",
                "Player",
                "Conservative score",
                "Smoothed rate",
                "Submissions",
                "Debut decks",
                "Solo debuts",
            ],
        ),
        "",
        "## Career total (unweighted, top 15)",
        "",
        "This is the original all-time view: every submission counts equally, so it "
        "rewards early pioneers and long careers. The smoothed rate is the main "
        "ranking; this table is context.",
        "",
        _markdown_table(
            top_career,
            [
                "career_rank",
                "username",
                "career_innovation_score",
                "smoothed_rate",
                "submissions",
                "debut_decks",
                "solo_debuts",
                "novelty_mean",
            ],
            [
                "Rank",
                "Player",
                "Career score",
                "Smoothed rate",
                "Submissions",
                "Debut decks",
                "Solo debuts",
                "Avg novelty",
            ],
        ),
        "",
        f"## Unweighted novelty rate (top 10, minimum {MIN_SUBMISSIONS} submissions)",
        "",
        "This diagnostic ignores recency and empirical Bayes shrinkage. It is the raw "
        "average novelty per submission, which favors players who almost always bring "
        "something new but can overrate small samples.",
        "",
        _markdown_table(
            top_rate,
            [
                "rate_rank",
                "username",
                "novelty_mean",
                "submissions",
                "debut_decks",
                "solo_debuts",
                "avg_prior_uses",
                "smoothed_rate",
            ],
            [
                "Rank",
                "Player",
                "Avg novelty",
                "Submissions",
                "Debut decks",
                "Solo debuts",
                "Avg prior uses",
                "Smoothed rate",
            ],
        ),
        "",
        "## Most influential pioneers (top 10)",
        "",
        "Innovation is not only about being first; it is also about changing the "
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
                "smoothed_rate",
            ],
            [
                "Player",
                "Decks pioneered",
                "Later uses of those decks",
                "Submissions",
                "Smoothed rate",
            ],
        ),
        "",
        "## Submission threshold sensitivity",
        "",
        "Scores are unchanged by the threshold; the threshold only changes who is "
        f"eligible to appear. The current cutoff is {MIN_SUBMISSIONS} submissions, which "
        f"leaves {len(qualified):,} ranked players. Lowering it to 1 would admit "
        f"{one_sub_count:,} one-submission players, whose scores are not evidence of a "
        "repeatable innovation record.",
        "",
        threshold_table,
        "",
        f"Across these thresholds the top 10 is "
        f"{'unchanged' if top10_stable else 'not stable'}. The practical effect is "
        f"mostly on the size and noise of the mid-table: {one_sub_count:,} players "
        "have exactly one submission, and their scores are not evidence of a repeatable "
        "innovation record.",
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
        "3. **Per-deck novelty.** A solo debut is worth 1.0. A joint debut is worth "
        "1.5 in total, split equally among the k players who submitted it that month. "
        "A later submission is worth `1 / (prior_uses + current_month_submissions)`: "
        "for example, 0.5 after one earlier-month use if submitted alone that month, "
        "or 0.1 if nine other players also submit it that month. This keeps the best "
        "single-submission score at 1.0, gives joint discoverers a modest bonus, and "
        "prevents later copies from being worth more than a joint debut.",
        "4. **Empirical Bayes smoothing.** Each submission gets "
        "`w = 0.5 ** (months_ago / 12)`. A player's raw weighted rate is "
        "`sum(w * novelty) / sum(w)`. The smoothed rate is "
        "`(sum(w * novelty) + mu * k) / (sum(w) + k)`, where `mu` is the global "
        "weighted mean and `k` is the prior strength in effective-submission units. "
        "I estimate `k` by moment matching on qualified players: "
        "`between_variance = (mean((raw_rate - mu)^2) - mu * (1 - mu) * mean(1 / n_eff)) "
        "/ (1 - mean(1 / n_eff))`, then `k = mu * (1 - mu) / between_variance - 1`. "
        "The pooled within-player variance is also reported for transparency; the prior "
        "strength itself uses the quasi-binomial sampling-variance approximation.",
        "5. **Tie-breakers.** Ties are broken by solo debut count, total debut count, "
        "submission count, then username. The career view uses career total, and the "
        "rate view uses unweighted average novelty.",
        "6. **League tier.** Each player's tier is the first word of their most recent "
        "league group. It reflects where the player is now, not their most frequent "
        "group or an innovation-based promotion.",
        "",
        "## Caveats and design choices",
        "",
        "- **Exact deck identity.** Two decks that differ by even one card are treated "
        "as different decks. This matches the brief's 'that deck' wording, but it means "
        "small card substitutions count as innovation.",
        "- **Same-month co-discovery.** If several players submit the same new deck in "
        "the same month, the joint debut's 1.5 total credit is split equally rather "
        "than given in full to each player. Solo debuts remain worth 1.0, so a solo "
        f"debut is still the best single-submission score. Only {co_discovery_share:.1%} "
        "of decks had more than one debut-month submitter.",
        "- **Recency choice.** The 12-month half-life is a deliberate current-form "
        "choice. The career view is unweighted and favors early pioneers because the "
        "card pool was smaller.",
        "- **Empirical Bayes prior.** The smoothed rate assumes a common prior across "
        "players and uses moment matching rather than a full likelihood. It is a "
        "stabilized rate estimate, not a significance test. The prior is estimated "
        "from players with at least two submissions.",
        "- **Quasi-binomial smoothing.** Novelty is continuous in [0, 1], not a count. "
        "The prior uses a moment-matched Beta-Binomial approximation: each weighted "
        "submission contributes one effective trial and `novelty` fractional successes. "
        "This is a stabilization device, not an exact generative model.",
        "- **Rate versus volume.** The smoothed rate is intentionally a rate: a prolific "
        "player does not lead just because they submitted more. The conservative score "
        "is retained for readers who prefer a volume-sensitive lower bound.",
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
        "- `output/monthly_summary.csv` — submissions, unique decks, and debut "
        "share by month.",
        "- `output/top_innovators.png` and `output/top_career_innovators.png` — charts.",
        "",
        f"At the deck level, {submissions['deck_norm'].nunique():,} decks debuted "
        f"across {debut_submissions:,} debut-month submissions ({debut_share:.1%} of "
        f"all submissions). Of those, {solo_debut_count:,} were solo debuts. Total "
        f"debut credit is {debut_credit_total:,.0f}: 1.0 for each solo debut and 1.5 "
        "for each joint-debut deck in total. The median submission had "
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

    def chart(
        frame: pd.DataFrame,
        score: str,
        title: str,
        path: Path,
        xlabel: str,
        decimals: int = 1,
    ) -> None:
        top = frame.sort_values(score, ascending=False).head(15).iloc[::-1]
        fig, ax = plt.subplots(figsize=(11, 7))
        colors = plt.cm.viridis(np.linspace(0.15, 0.85, len(top)))
        bars = ax.barh(top["username"], top[score], color=colors, height=0.72)
        ax.set_xlabel(xlabel)
        ax.set_title(title, loc="left", fontsize=15, fontweight="bold")
        ax.spines[["top", "right"]].set_visible(False)
        ax.grid(axis="x", alpha=0.25, linewidth=0.8)
        ax.set_axisbelow(True)

        max_score = top[score].max()
        for bar, (_, row) in zip(bars, top.iterrows()):
            label = (
                f"{row[score]:.{decimals}f}  "
                f"({int(row['debut_decks'])} debuts / "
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
            "half-life, empirical Bayes shrinkage, and a joint-debut bonus of 1.5 "
            "split among same-month co-discoverers.",
            fontsize=8,
            color="#666666",
        )
        fig.tight_layout(rect=(0, 0.03, 1, 1))
        fig.savefig(path, dpi=200, bbox_inches="tight")
        plt.close(fig)

    chart(
        qualified,
        "smoothed_rate",
        "3 Card Blind — Top 15 innovators, smoothed 12-month rate",
        OUTPUT_DIR / "top_innovators.png",
        "Smoothed novelty rate (0–1)",
        decimals=3,
    )
    chart(
        qualified,
        "career_innovation_score",
        "3 Card Blind — Top 15 innovators, career total",
        OUTPUT_DIR / "top_career_innovators.png",
        "Career innovation score",
    )


def main() -> None:
    DATA_DIR.mkdir(exist_ok=True)
    OUTPUT_DIR.mkdir(exist_ok=True)

    hyper_path = download_and_extract()
    print(f"Using extract: {hyper_path}")

    raw_submissions = load_submissions(hyper_path)
    raw_submissions.to_csv(DATA_DIR / "submissions_raw.csv", index=False)

    submissions = add_prior_use_counts(raw_submissions)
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
        "smoothed_rate",
        "conservative_score",
        "conservative_rank",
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
        "prior_mean",
        "prior_strength",
        "within_variance",
        "between_variance",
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
    print("\nTop 10 smoothed innovation rate (12-month half-life):")
    print(
        qualified.sort_values("rank")
        .head(10)[
            [
                "rank",
                "username",
                "smoothed_rate",
                "weighted_novelty_mean",
                "conservative_score",
                "submissions",
                "debut_decks",
                "solo_debuts",
                "effective_submissions",
            ]
        ]
        .to_string(index=False)
    )
    print("\nTop 5 career total:")
    print(
        qualified.sort_values("career_rank")
        .head(5)[
            [
                "career_rank",
                "username",
                "career_innovation_score",
                "smoothed_rate",
                "submissions",
            ]
        ]
        .to_string(index=False)
    )


if __name__ == "__main__":
    main()
