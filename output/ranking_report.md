# The Unofficial 3CB Whimsy Ranking

Data snapshot: **10,407 submissions** from **2,464 players** across **51 months with submissions** (August 2022 – November 2026). **4,439 distinct decks** were submitted. The busiest month was August 2025 with 367 submissions.

## How the ranking works

Each row in the source data is a player-month submission of a three-card deck. For every submission I count how many earlier-month submissions used the exact same three-card list. A deck that had never appeared before earns the most base novelty; a deck that had already been submitted many times earns little. Win rate then scales the result.

- **Deck whimsy.** Before the win-rate adjustment, a solo novel deck is worth `1.0`. A joint novel deck is worth `1.5` in total, split equally among everyone who submitted that deck in its first month. A later submission is worth `1 / (prior_uses + current_month_submissions)`, where `prior_uses` counts submissions of the same deck in strictly earlier months and `current_month_submissions` includes the submission itself.
- **Functional-deck reward.** Decks with at least a 50% win rate keep their full novelty. Below 50%, novelty is scaled by `win_rate / 0.5`: a 40% deck keeps 80%, and a 20% deck keeps 40%. This adjusted novelty is the individual score used by every view because there's a difference between being whimsical and being just bad.
- **Monthly timeline.** From a player's first submission month through the latest data month, every month is one observation. A month with no submission from the player scores `0`; months before the first submission are excluded.
- **Main whimsy score.** The primary score is the 12-month weighted total over those monthly observations: `sum(w_m * monthly_score_m)`, where `w_m = 0.5 ** (months_ago / 12)` and `monthly_score_m` is the month's win-rate-adjusted novelty or 0. It is a descriptive total, not a confidence-adjusted estimate.
- **Career total.** The unweighted `sum(monthly_score_m)` uses the same monthly window and is kept as a secondary view for long-run contribution.
- Players need at least **2 submissions** to be ranked. That leaves **1,411 qualified players** out of 2,464.

## Whimsy ranking (12-month half-life, missed months = 0, top 25)

The primary ranking scores each player on a monthly timeline. A month with no submission from the player is a zero, so gaps and inactivity reduce the score; months before the first submission are excluded.

| Rank | Player | 12-month whimsy | Career whimsy | Submissions | Months | Missed | Novel decks | Solo novel decks | Monthly avg | Avg prior uses |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Meriadoctor | 8.309 | 16.503 | 28 | 30 | 2 | 17 | 14 | 0.550 | 5.214 |
| 2 | SuperYahoo | 8.073 | 17.298 | 30 | 30 | 1 | 17 | 16 | 0.577 | 2.067 |
| 3 | Izzle42 | 7.841 | 12.539 | 20 | 20 | 0 | 13 | 10 | 0.627 | 0.700 |
| 4 | Sea-Kay | 7.115 | 20.102 | 42 | 42 | 0 | 20 | 11 | 0.479 | 2.452 |
| 5 | ChesseTheWasp | 6.927 | 17.793 | 31 | 39 | 9 | 17 | 17 | 0.456 | 1.065 |
| 6 | Lucassis | 6.897 | 15.327 | 23 | 27 | 4 | 16 | 13 | 0.568 | 0.739 |
| 7 | Storm Crow Go | 6.794 | 9.095 | 12 | 12 | 0 | 12 | 12 | 0.758 | 0.000 |
| 8 | Ploop102 | 6.356 | 10.499 | 25 | 25 | 0 | 10 | 7 | 0.420 | 4.080 |
| 9 | oozoq | 6.155 | 9.541 | 27 | 27 | 0 | 9 | 5 | 0.353 | 6.444 |
| 10 | Cyrcle | 6.067 | 11.358 | 25 | 30 | 5 | 13 | 11 | 0.379 | 6.440 |
| 11 | Dryad of the Cycle | 6.062 | 11.832 | 21 | 23 | 2 | 14 | 12 | 0.514 | 0.524 |
| 12 | possibility-storm | 6.031 | 7.933 | 10 | 10 | 0 | 10 | 8 | 0.793 | 0.000 |
| 13 | Fractal | 6.026 | 9.171 | 19 | 19 | 0 | 10 | 6 | 0.483 | 3.421 |
| 14 | yumyum36 | 5.986 | 17.460 | 32 | 41 | 9 | 20 | 15 | 0.426 | 1.875 |
| 15 | Beanslinger2 | 5.963 | 10.738 | 21 | 21 | 0 | 10 | 7 | 0.511 | 2.714 |
| 16 | RandomPachi | 5.937 | 9.597 | 21 | 21 | 0 | 10 | 5 | 0.457 | 3.000 |
| 17 | shamu | 5.887 | 8.153 | 12 | 12 | 0 | 9 | 7 | 0.679 | 0.833 |
| 18 | Xenon | 5.625 | 13.790 | 25 | 31 | 6 | 15 | 13 | 0.445 | 2.920 |
| 19 | Qvaak | 5.620 | 15.779 | 35 | 36 | 1 | 20 | 15 | 0.438 | 3.429 |
| 20 | Oophies | 5.599 | 7.423 | 10 | 10 | 0 | 9 | 7 | 0.742 | 1.100 |
| 21 | Reptare | 5.569 | 7.960 | 19 | 19 | 0 | 8 | 7 | 0.419 | 4.000 |
| 22 | spideroi | 5.552 | 12.217 | 34 | 35 | 1 | 12 | 11 | 0.349 | 5.676 |
| 23 | Arctuiss | 5.521 | 11.403 | 17 | 38 | 21 | 12 | 11 | 0.300 | 0.412 |
| 24 | Books | 5.440 | 10.651 | 23 | 27 | 4 | 12 | 10 | 0.394 | 4.478 |
| 25 | N | 5.431 | 7.355 | 15 | 16 | 1 | 10 | 9 | 0.460 | 2.133 |

## Career total (unweighted, top 15)

This is the all-time view over the same monthly window: every month counts equally, and missed months are zeros. It rewards early pioneers and long careers; the 12-month whimsy is the main ranking.

| Rank | Player | Career whimsy | 12-month whimsy | Submissions | Months | Missed | Novel decks | Solo novel decks | Monthly avg |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Sea-Kay | 20.102 | 7.115 | 42 | 42 | 0 | 20 | 11 | 0.479 |
| 2 | ChesseTheWasp | 17.793 | 6.927 | 31 | 39 | 9 | 17 | 17 | 0.456 |
| 3 | yumyum36 | 17.460 | 5.986 | 32 | 41 | 9 | 20 | 15 | 0.426 |
| 4 | SuperYahoo | 17.298 | 8.073 | 30 | 30 | 1 | 17 | 16 | 0.577 |
| 5 | AurebeshX | 17.294 | 2.708 | 22 | 51 | 29 | 19 | 16 | 0.339 |
| 6 | Meriadoctor | 16.503 | 8.309 | 28 | 30 | 2 | 17 | 14 | 0.550 |
| 7 | Qvaak | 15.779 | 5.620 | 35 | 36 | 1 | 20 | 15 | 0.438 |
| 8 | Lucassis | 15.327 | 6.897 | 23 | 27 | 4 | 16 | 13 | 0.568 |
| 9 | Telph | 15.222 | 4.997 | 31 | 40 | 9 | 14 | 13 | 0.381 |
| 10 | Ikorn | 14.319 | 4.629 | 40 | 40 | 0 | 12 | 5 | 0.358 |
| 11 | Xenon | 13.790 | 5.625 | 25 | 31 | 6 | 15 | 13 | 0.445 |
| 12 | cerel | 13.764 | 4.203 | 36 | 38 | 2 | 15 | 15 | 0.362 |
| 13 | SubNova42 | 13.599 | 2.730 | 25 | 41 | 16 | 16 | 8 | 0.332 |
| 14 | Epsilon>0 | 13.534 | 5.202 | 34 | 34 | 0 | 11 | 8 | 0.398 |
| 15 | Tarvis | 13.484 | 1.346 | 19 | 51 | 32 | 15 | 13 | 0.264 |

## Highest monthly whimsy average (top 10, minimum 2 submissions)

This view ranks by average monthly whimsy from first submission through the latest data month, with missed months as 0. It favors short, dense records; the 12-month whimsy remains the main ranking.

| Rank | Player | Monthly avg | Months | Missed | Submissions | Novel decks | Solo novel decks | 12-month whimsy |
|---|---|---|---|---|---|---|---|---|
| 1 | tyduncanson | 0.976 | 2 | 0 | 2 | 2 | 2 | 1.896 |
| 2 | the_meh_dev | 0.870 | 3 | 0 | 3 | 3 | 3 | 2.482 |
| 3 | Jek15 | 0.845 | 2 | 0 | 2 | 2 | 2 | 1.634 |
| 4 | Peridette | 0.845 | 2 | 0 | 2 | 2 | 2 | 1.634 |
| 5 | Wraith of Wrath | 0.845 | 2 | 0 | 2 | 2 | 2 | 1.634 |
| 6 | mattyloz | 0.825 | 3 | 0 | 3 | 3 | 3 | 2.332 |
| 7 | possibility-storm | 0.793 | 10 | 0 | 10 | 10 | 8 | 6.031 |
| 8 | H2ph | 0.762 | 3 | 0 | 3 | 3 | 3 | 2.141 |
| 9 | I'm_Bad_at_Chess | 0.759 | 6 | 1 | 5 | 5 | 5 | 3.874 |
| 10 | Storm Crow Go | 0.758 | 12 | 0 | 12 | 12 | 12 | 6.794 |

## What the missed-month rule changes

The zero rule separates sustained participation from sparse hit-and-run records. Long gaps add zeros to the main weighted total, while the rate view can still reward a player's active months. The rate view is the purest expression of the zero rule, but it favors short records: a player with only a few perfect months can top the rate table while ranking much lower on the weighted total. The main ranking deliberately rewards a longer record of novel submissions.

## Submission threshold sensitivity

Scores are unchanged by the threshold; the threshold only changes who is eligible to appear. The current cutoff is 2 submissions, which leaves 1,411 ranked players. Lowering it to 1 would admit 1,053 one-submission players, whose scores are not evidence of a repeatable whimsy record.

| Threshold | Ranked players | Top 3 |
|---|---:|---|
| None (1+) | 2,464 | Meriadoctor (8.31); SuperYahoo (8.07); Izzle42 (7.84) |
| >= 2 | 1,411 | Meriadoctor (8.31); SuperYahoo (8.07); Izzle42 (7.84) |
| >= 3 | 1,004 | Meriadoctor (8.31); SuperYahoo (8.07); Izzle42 (7.84) |
| >= 5 | 614 | Meriadoctor (8.31); SuperYahoo (8.07); Izzle42 (7.84) |
| >= 10 | 280 | Meriadoctor (8.31); SuperYahoo (8.07); Izzle42 (7.84) |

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
3. **Per-deck novelty.** A solo novel deck is worth 1.0. A joint novel deck is worth 1.5 in total, split equally among the k players who submitted it that month. A later submission is worth `1 / (prior_uses + current_month_submissions)`: for example, 0.5 after one earlier-month use if submitted alone that month, or 0.1 if nine other players also submit it that month. Before the win-rate adjustment, this keeps the best single-submission score at 1.0, gives joint discoverers a modest bonus, and prevents later copies from being worth more than a joint novel deck. Decks with at least a 50% win rate then keep the full value; below 50%, it is multiplied by `win_rate / 0.5`. This adjusted value is the submission's novelty score.
4. **Monthly player aggregation.** For each player, the timeline runs from their first submission month through the latest data month. A month with a submission has that submission's win-rate-adjusted novelty; a month without one has novelty 0. Months before the first submission are excluded. Each month gets `w = 0.5 ** (months_ago / 12)`. The main score is the weighted total `sum(w * monthly_score)`. The career whimsy is the unweighted `sum(monthly_score)`. Mean whimsy is the unweighted average of `monthly_score` over the same window, including missed months as zero. All views are descriptive; no uncertainty penalty is applied.
5. **Tie-breakers.** Ties are broken by solo novel deck count, total novel deck count, weighted monthly average, submission count, then username. The career view uses the unweighted monthly average; the rate view uses monthly average first.
6. **League tier.** Each player's tier is the first word of their most recent league group. It reflects where the player is now, not their most frequent group or a whimsy-based promotion.

## Caveats and design choices

- **Exact deck identity.** Two decks that differ by even one card are treated as different decks. This matches the brief's 'that deck' wording, but it means small card substitutions count as whimsy.
- **Same-month co-discovery.** If several players submit the same new deck in the same month, the joint novel deck's 1.5 total credit is split equally rather than given in full to each player. Solo novel decks remain worth 1.0, so a solo novel deck is still the best single-submission score. Only 6.8% of decks had more than one submitter in their first month.
- **Missed months.** The monthly window uses the months in which the league had submissions. A league month with no submission from the player is a zero, so inactivity is penalized. Months before the first submission are excluded; the workbook does not show league membership before that first submission.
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

At the deck level, 4,439 decks first appeared across 5,141 first-month submissions (49.4% of all submissions). Of those, 4,137 were solo novel decks. Total novel-deck credit is 3,702: 1.0 for each solo novel deck and 1.5 for each joint novel deck in total. The median submission had 1 prior use.
