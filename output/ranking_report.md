# The Unofficial 3CB Whimsy Ranking

Data snapshot: **10,407 submissions** from **2,464 players** across **51 months with submissions** (August 2022 – November 2026). **4,439 distinct decks** were submitted. The busiest month was August 2025 with 367 submissions.

## How the ranking works

Each row in the source data is a player-month submission of a three-card deck. For every submission I count how many earlier-month submissions used the exact same three-card list. A deck that had never appeared before is maximally whimsical; a deck that had already been submitted many times is not.

- **Deck whimsy.** A solo novel deck is worth `1.0`. A joint novel deck is worth `1.5` in total, split equally among everyone who submitted that deck in its first month. A later submission is worth `1 / (prior_uses + current_month_submissions)`, where `prior_uses` counts submissions of the same deck in strictly earlier months and `current_month_submissions` includes the submission itself.
- **Monthly timeline.** From a player's first submission month through the latest data month, every month is one observation. A month with no submission scores `0`; months before the player's first submission are excluded.
- **Main whimsy score.** The primary score is the 12-month weighted total over those monthly observations: `sum(w_m * monthly_score_m)`, where `w_m = 0.5 ** (months_ago / 12)` and `monthly_score_m` is the month's novelty or 0. It is a descriptive total, not a confidence-adjusted estimate.
- **Career total.** The unweighted `sum(monthly_score_m)` uses the same monthly window and is kept as a secondary view for long-run contribution.
- **Win-adjusted comparison.** `win_adjusted_innovation_score` uses the same weighted total, but multiplies each submission's novelty by `win_rate / 0.5` when win rate is below 50%; submissions at or above 50% are unchanged. It is a comparison column, not the main ranking.
- Players need at least **2 submissions** to be ranked. That leaves **1,411 qualified players** out of 2,464.

## Whimsy ranking (12-month half-life, missed months = 0, top 25)

The primary ranking scores each player on a monthly timeline. A month with no submission is a zero, so gaps and inactivity reduce the score; months before the player's first submission are excluded.

| Rank | Player | 12-month whimsy | Win-adj. whimsy | Career whimsy | Submissions | Months | Missed | Novel decks | Solo novel decks | Monthly avg | Avg prior uses |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | SuperYahoo | 9.659 | 8.073 | 21.010 | 30 | 30 | 0 | 17 | 16 | 0.700 | 2.067 |
| 2 | Meriadoctor | 9.093 | 8.309 | 17.930 | 28 | 30 | 2 | 17 | 14 | 0.598 | 5.214 |
| 3 | Storm Crow Go | 8.909 | 6.794 | 12.000 | 12 | 12 | 0 | 12 | 12 | 1.000 | 0.000 |
| 4 | Izzle42 | 8.597 | 7.841 | 13.772 | 20 | 20 | 0 | 13 | 10 | 0.689 | 0.700 |
| 5 | ChesseTheWasp | 8.424 | 6.927 | 22.126 | 31 | 39 | 8 | 17 | 17 | 0.567 | 1.065 |
| 6 | Dryad of the Cycle | 8.099 | 6.062 | 15.617 | 21 | 23 | 2 | 14 | 12 | 0.679 | 0.524 |
| 7 | Lucassis | 7.711 | 6.897 | 17.250 | 23 | 27 | 4 | 16 | 13 | 0.639 | 0.739 |
| 8 | Sea-Kay | 7.455 | 7.115 | 21.355 | 42 | 42 | 0 | 20 | 11 | 0.508 | 2.452 |
| 9 | Cyrcle | 7.231 | 6.067 | 13.533 | 25 | 30 | 5 | 13 | 11 | 0.451 | 6.440 |
| 10 | possibility-storm | 7.096 | 6.031 | 9.250 | 10 | 10 | 0 | 10 | 8 | 0.925 | 0.000 |
| 11 | N | 6.981 | 5.431 | 9.755 | 15 | 16 | 1 | 10 | 9 | 0.610 | 2.133 |
| 12 | Books | 6.974 | 5.440 | 13.032 | 23 | 27 | 4 | 12 | 10 | 0.483 | 4.478 |
| 13 | spideroi | 6.941 | 5.552 | 15.038 | 34 | 35 | 1 | 12 | 11 | 0.430 | 5.676 |
| 14 | Ploop102 | 6.838 | 6.356 | 11.092 | 25 | 25 | 0 | 10 | 7 | 0.444 | 4.080 |
| 15 | Qvaak | 6.813 | 5.620 | 19.764 | 35 | 36 | 1 | 20 | 15 | 0.549 | 3.429 |
| 16 | yumyum36 | 6.785 | 5.986 | 20.152 | 32 | 41 | 9 | 20 | 15 | 0.492 | 1.875 |
| 17 | ThePrimalPrime | 6.690 | 4.911 | 13.000 | 13 | 41 | 28 | 13 | 13 | 0.317 | 0.000 |
| 18 | JoMo | 6.543 | 4.821 | 10.250 | 13 | 15 | 2 | 9 | 8 | 0.683 | 0.462 |
| 19 | Mercury Mercury | 6.525 | 3.400 | 8.083 | 9 | 9 | 0 | 8 | 7 | 0.898 | 0.222 |
| 20 | Xenon | 6.433 | 5.625 | 15.597 | 25 | 31 | 6 | 15 | 13 | 0.503 | 2.920 |
| 21 | Beanslinger2 | 6.382 | 5.963 | 11.251 | 21 | 21 | 0 | 10 | 7 | 0.536 | 2.714 |
| 22 | shamu | 6.381 | 5.887 | 8.867 | 12 | 12 | 0 | 9 | 7 | 0.739 | 0.833 |
| 23 | Brangus | 6.367 | 5.201 | 9.267 | 13 | 13 | 0 | 9 | 7 | 0.713 | 0.538 |
| 24 | Arctuiss | 6.304 | 5.521 | 13.500 | 17 | 38 | 21 | 12 | 11 | 0.355 | 0.412 |
| 25 | Reptare | 6.277 | 5.569 | 8.919 | 19 | 19 | 0 | 8 | 7 | 0.469 | 4.000 |

## Career total (unweighted, top 15)

This is the all-time view over the same monthly window: every month counts equally, and missed months are zeros. It rewards early pioneers and long careers; the 12-month whimsy is the main ranking.

| Rank | Player | Career whimsy | 12-month whimsy | Submissions | Months | Missed | Novel decks | Solo novel decks | Monthly avg |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ChesseTheWasp | 22.126 | 8.424 | 31 | 39 | 8 | 17 | 17 | 0.567 |
| 2 | Sea-Kay | 21.355 | 7.455 | 42 | 42 | 0 | 20 | 11 | 0.508 |
| 3 | SuperYahoo | 21.010 | 9.659 | 30 | 30 | 0 | 17 | 16 | 0.700 |
| 4 | yumyum36 | 20.152 | 6.785 | 32 | 41 | 9 | 20 | 15 | 0.492 |
| 5 | Qvaak | 19.764 | 6.813 | 35 | 36 | 1 | 20 | 15 | 0.549 |
| 6 | AurebeshX | 19.333 | 3.136 | 22 | 51 | 29 | 19 | 16 | 0.379 |
| 7 | cerel | 18.837 | 5.772 | 36 | 38 | 2 | 15 | 15 | 0.496 |
| 8 | Meriadoctor | 17.930 | 9.093 | 28 | 30 | 2 | 17 | 14 | 0.598 |
| 9 | Telph | 17.837 | 5.882 | 31 | 40 | 9 | 14 | 13 | 0.446 |
| 10 | Lucassis | 17.250 | 7.711 | 23 | 27 | 4 | 16 | 13 | 0.639 |
| 11 | Draper | 16.179 | 2.790 | 23 | 51 | 28 | 14 | 14 | 0.317 |
| 12 | Dryad of the Cycle | 15.617 | 8.099 | 21 | 23 | 2 | 14 | 12 | 0.679 |
| 13 | Xenon | 15.597 | 6.433 | 25 | 31 | 6 | 15 | 13 | 0.503 |
| 14 | Tarvis | 15.271 | 1.516 | 19 | 51 | 32 | 15 | 13 | 0.299 |
| 15 | spideroi | 15.038 | 6.941 | 34 | 35 | 1 | 12 | 11 | 0.430 |

## Highest monthly whimsy average (top 10, minimum 2 submissions)

This view ranks by average monthly whimsy from first submission through the latest data month, with missed months as 0. It favors short, dense records; the 12-month whimsy remains the main ranking.

| Rank | Player | Monthly avg | Months | Missed | Submissions | Novel decks | Solo novel decks | 12-month whimsy |
|---|---|---|---|---|---|---|---|---|
| 1 | Storm Crow Go | 1.000 | 12 | 0 | 12 | 12 | 12 | 8.909 |
| 2 | H2ph | 1.000 | 3 | 0 | 3 | 3 | 3 | 2.835 |
| 3 | mattyloz | 1.000 | 3 | 0 | 3 | 3 | 3 | 2.835 |
| 4 | the_meh_dev | 1.000 | 3 | 0 | 3 | 3 | 3 | 2.835 |
| 5 | Jek15 | 1.000 | 2 | 0 | 2 | 2 | 2 | 1.944 |
| 6 | Peridette | 1.000 | 2 | 0 | 2 | 2 | 2 | 1.944 |
| 7 | Wraith of Wrath | 1.000 | 2 | 0 | 2 | 2 | 2 | 1.944 |
| 8 | tyduncanson | 1.000 | 2 | 0 | 2 | 2 | 2 | 1.944 |
| 9 | possibility-storm | 0.925 | 10 | 0 | 10 | 10 | 8 | 7.096 |
| 10 | Griffim | 0.900 | 5 | 0 | 5 | 4 | 4 | 3.969 |

## What the missed-month rule changes

The zero rule separates sustained participation from sparse hit-and-run records. Long gaps add zeros to the main weighted total, while the rate view can still reward a player's active months. The rate view is the purest expression of the zero rule, but it favors short records: a player with only a few perfect months can top the rate table while ranking much lower on the weighted total. The main ranking deliberately rewards a longer record of novel submissions.

## Submission threshold sensitivity

Scores are unchanged by the threshold; the threshold only changes who is eligible to appear. The current cutoff is 2 submissions, which leaves 1,411 ranked players. Lowering it to 1 would admit 1,053 one-submission players, whose scores are not evidence of a repeatable whimsy record.

| Threshold | Ranked players | Top 3 |
|---|---:|---|
| None (1+) | 2,464 | SuperYahoo (9.66); Meriadoctor (9.09); Storm Crow Go (8.91) |
| >= 2 | 1,411 | SuperYahoo (9.66); Meriadoctor (9.09); Storm Crow Go (8.91) |
| >= 3 | 1,004 | SuperYahoo (9.66); Meriadoctor (9.09); Storm Crow Go (8.91) |
| >= 5 | 614 | SuperYahoo (9.66); Meriadoctor (9.09); Storm Crow Go (8.91) |
| >= 10 | 280 | SuperYahoo (9.66); Meriadoctor (9.09); Storm Crow Go (8.91) |

Across these thresholds the top 10 is unchanged. The practical effect is mostly on the size and noise of the mid-table: 1,053 players have exactly one submission, and their scores are not evidence of a repeatable whimsy record.


## Most-submitted decks (top 10)

For context, these are the decks that spread most widely. The first submitter(s) listed below were the earliest players to use the deck.

| Deck | First month | Submissions | Unique players | First submitter(s) |
|---|---|---|---|---|
| Chancellor of the Forge / Foil / Island | 2023-08 | 76 | 69 | aw |
| Daze / Island / Sleep-Cursed Faerie | 2023-11 | 75 | 67 | SnailOnSpeed; may |
| Island / Sea's Claim / Sleep-Cursed Faerie | 2024-03 | 75 | 58 | aanginer |
| Assassin's Trophy / Golgari Rot Farm / Treetop Village | 2023-12 | 68 | 56 | Jays3Cards |
| Alpine Moon / Hammerheim / Heartfire Hero | 2024-08 | 68 | 50 | Alvi; BOXOJOE; Nightcap; Trinity; Yum |
| Dark Ritual / Swamp / Unstoppable Slasher | 2024-10 | 68 | 46 | Cephalopod; Daggtex; Googy-Ham; Jimothy; OmneAurumNon +7 more |
| Chancellor of the Forge / Dwarven Hold / Fury | 2023-06 | 56 | 44 | Semarlow |
| Dreadhorde Invasion / Peat Bog / Smallpox | 2023-02 | 51 | 30 | platform |
| Barren Glory / Lotus Bloom / Lotus Bloom | 2023-12 | 48 | 33 | Rubber Ducko |
| Mana Crypt / Phyrexian Dreadnought / The Mycosynth Gardens | 2023-12 | 46 | 32 | Aethus |

## Methodology details

1. **Unit of analysis.** A submission is one player's deck in one league-month. The workbook's `Decklist` field identifies the three cards; I normalize whitespace, lowercase the names, and sort the cards so that ordering and capitalization cannot create false novelty.
2. **Prior uses.** Submissions are grouped by normalized deck and month. `prior_uses` is the number of rows for the same deck in earlier months. Same-month submissions do not count as prior uses, following the brief's wording.
3. **Per-deck novelty.** A solo novel deck is worth 1.0. A joint novel deck is worth 1.5 in total, split equally among the k players who submitted it that month. A later submission is worth `1 / (prior_uses + current_month_submissions)`: for example, 0.5 after one earlier-month use if submitted alone that month, or 0.1 if nine other players also submit it that month. This keeps the best single-submission score at 1.0, gives joint discoverers a modest bonus, and prevents later copies from being worth more than a joint novel deck.
4. **Monthly player aggregation.** For each player, the timeline runs from their first submission month through the latest data month. A month with a submission has that submission's novelty; a month without one has novelty 0. Months before the first submission are excluded. Each month gets `w = 0.5 ** (months_ago / 12)`. The main score is the weighted total `sum(w * monthly_score)`. The career whimsy is the unweighted `sum(monthly_score)`. Mean whimsy is the unweighted average of `monthly_score` over the same window, including missed months as zero. Win-adjusted whimsy repeats the weighted total after multiplying each submission's novelty by `win_rate / 0.5` when win rate is below 50%. All views are descriptive; no uncertainty penalty is applied.
5. **Tie-breakers.** Ties are broken by solo novel deck count, total novel deck count, weighted monthly average, submission count, then username. The career view uses the unweighted monthly average; the rate view uses monthly average first.
6. **League tier.** Each player's tier is the first word of their most recent league group. It reflects where the player is now, not their most frequent group or a whimsy-based promotion.

## Caveats and design choices

- **Exact deck identity.** Two decks that differ by even one card are treated as different decks. This matches the brief's 'that deck' wording, but it means small card substitutions count as whimsy.
- **Same-month co-discovery.** If several players submit the same new deck in the same month, the joint novel deck's 1.5 total credit is split equally rather than given in full to each player. Solo novel decks remain worth 1.0, so a solo novel deck is still the best single-submission score. Only 6.8% of decks had more than one submitter in their first month.
- **Missed months.** The monthly window uses the months in which the league had submissions. A month with submissions but none from the player is a zero, so inactivity is penalized. Months before the player's first submission are excluded; the workbook does not show league membership before that first submission.
- **Recency choice.** The 12-month half-life is a deliberate current-form choice. The career view is unweighted and favors early pioneers because the card pool was smaller.
- **Total, not a rate.** The score is a recency-weighted total, not a monthly average and not a confidence-adjusted estimate. It rewards sustained novel output; the rate view is available separately.
- **All leagues included.** Novice, Aspirant, Contender, and Exemplar submissions are pooled. The `current_group` column in the player CSV gives each player's most recent league group.
- **No legality filter.** Decks are scored as submitted. Cards that were banned later are not removed retroactively.

## Files

- `output/player_innovation_ranking.csv` — one row per player, with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission, with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck, with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and novel share by month.
- `output/top_innovators.png` and `output/top_career_innovators.png` — charts.

At the deck level, 4,439 decks first appeared across 5,141 first-month submissions (49.4% of all submissions). Of those, 4,137 were solo novel decks. Total novel-deck credit is 4,590: 1.0 for each solo novel deck and 1.5 for each joint novel deck in total. The median submission had 1 prior use.
