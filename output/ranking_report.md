# The Unofficial 3CB Whimsy Ranking

Data snapshot: **10,407 submissions** from **2,464 players** across **51 months with submissions** (August 2022 – November 2026). **4,439 distinct decks** were submitted. The busiest month was August 2025 with 367 submissions.

## How the ranking works

Each row in the source data is a player-month submission of a three-card deck. For every submission I count how many earlier-month submissions used the exact same three-card list. A deck that had never appeared before is maximally whimsical; a deck that had already been submitted many times is not.

- **Deck whimsy.** A solo novel deck is worth `1.0`. A joint novel deck is worth `1.5` in total, split equally among everyone who submitted that deck in its first month. A later submission is worth `1 / (prior_uses + current_month_submissions)`, where `prior_uses` counts submissions of the same deck in strictly earlier months and `current_month_submissions` includes the submission itself.
- **Monthly timeline.** From a player's first submission month through the latest data month, every month is one observation. A month with no submission scores `0`; months before the player's first submission are excluded.
- **Main whimsy score.** The primary score is a 12-month weighted lower bound over those monthly observations: `sum(w_m * monthly_score_m) - 1.645 * SD(monthly_score_m) * sqrt(sum(w_m^2))`, where `w_m = 0.5 ** (months_ago / 12)` and `monthly_score_m` is the month's novelty or 0. The standard error uses every month, including zero months.
- **Career total.** The unweighted version, `sum(monthly_score_m) - 1.645 * SD(monthly_score_m) * sqrt(months)`, uses the same monthly window and is kept as a secondary view for long-run contribution.
- Players need at least **2 submissions** to be ranked. That leaves **1,411 qualified players** out of 2,464.

## Whimsy ranking (12-month half-life, missed months = 0, top 25)

The primary ranking scores each player on a monthly timeline. A month with no submission is a zero, so gaps and inactivity reduce the score; months before the player's first submission are excluded.

| Rank | Player | 12-month whimsy | Career whimsy | Submissions | Months | Missed | Novel decks | Solo novel decks | Monthly avg | Avg prior uses |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Storm Crow Go | 8.909 | 12.000 | 12 | 12 | 0 | 12 | 12 | 1.000 | 0.000 |
| 2 | SuperYahoo | 7.903 | 17.781 | 30 | 30 | 0 | 17 | 16 | 0.700 | 2.067 |
| 3 | Meriadoctor | 7.049 | 14.172 | 28 | 30 | 2 | 17 | 14 | 0.598 | 5.214 |
| 4 | Izzle42 | 6.902 | 11.133 | 20 | 20 | 0 | 13 | 10 | 0.689 | 0.700 |
| 5 | possibility-storm | 6.400 | 8.372 | 10 | 10 | 0 | 10 | 8 | 0.925 | 0.000 |
| 6 | ChesseTheWasp | 6.359 | 17.842 | 31 | 39 | 8 | 17 | 17 | 0.567 | 1.065 |
| 7 | Dryad of the Cycle | 6.294 | 12.650 | 21 | 23 | 2 | 14 | 12 | 0.679 | 0.524 |
| 8 | Lucassis | 5.757 | 13.820 | 23 | 27 | 4 | 16 | 13 | 0.639 | 0.739 |
| 9 | Sea-Kay | 5.662 | 17.501 | 42 | 42 | 0 | 20 | 11 | 0.508 | 2.452 |
| 10 | Mercury Mercury | 5.615 | 6.961 | 9 | 9 | 0 | 8 | 7 | 0.898 | 0.222 |
| 11 | Cyrcle | 5.006 | 9.444 | 25 | 30 | 5 | 13 | 11 | 0.451 | 6.440 |
| 12 | Ploop102 | 4.978 | 7.931 | 25 | 25 | 0 | 10 | 7 | 0.444 | 4.080 |
| 13 | spideroi | 4.927 | 11.068 | 34 | 35 | 1 | 12 | 11 | 0.430 | 5.676 |
| 14 | N | 4.877 | 6.727 | 15 | 16 | 1 | 10 | 9 | 0.610 | 2.133 |
| 15 | shamu | 4.847 | 6.840 | 12 | 12 | 0 | 9 | 7 | 0.739 | 0.833 |
| 16 | Books | 4.814 | 9.240 | 23 | 27 | 4 | 12 | 10 | 0.483 | 4.478 |
| 17 | Brangus | 4.785 | 7.130 | 13 | 13 | 0 | 9 | 7 | 0.713 | 0.538 |
| 18 | Qvaak | 4.784 | 15.712 | 35 | 36 | 1 | 20 | 15 | 0.549 | 3.429 |
| 19 | JoMo | 4.753 | 7.726 | 13 | 15 | 2 | 9 | 8 | 0.683 | 0.462 |
| 20 | JoeKell | 4.684 | 6.442 | 13 | 13 | 0 | 9 | 6 | 0.660 | 0.615 |
| 21 | yumyum36 | 4.628 | 15.569 | 32 | 41 | 9 | 20 | 15 | 0.492 | 1.875 |
| 22 | RandomPachi | 4.616 | 7.650 | 21 | 21 | 0 | 10 | 5 | 0.488 | 3.000 |
| 23 | Beanslinger2 | 4.586 | 8.403 | 21 | 21 | 0 | 10 | 7 | 0.536 | 2.714 |
| 24 | oozoq | 4.527 | 6.726 | 27 | 27 | 0 | 9 | 5 | 0.359 | 6.444 |
| 25 | billie_alpaca | 4.434 | 7.515 | 16 | 16 | 0 | 9 | 6 | 0.613 | 2.750 |

## Career total (unweighted, top 15)

This is the all-time view over the same monthly window: every month counts equally, and missed months are zeros. It rewards early pioneers and long careers; the 12-month whimsy is the main ranking.

| Rank | Player | Career whimsy | 12-month whimsy | Submissions | Months | Missed | Novel decks | Solo novel decks | Monthly avg |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ChesseTheWasp | 17.842 | 6.359 | 31 | 39 | 8 | 17 | 17 | 0.567 |
| 2 | SuperYahoo | 17.781 | 7.903 | 30 | 30 | 0 | 17 | 16 | 0.700 |
| 3 | Sea-Kay | 17.501 | 5.662 | 42 | 42 | 0 | 20 | 11 | 0.508 |
| 4 | Qvaak | 15.712 | 4.784 | 35 | 36 | 1 | 20 | 15 | 0.549 |
| 5 | yumyum36 | 15.569 | 4.628 | 32 | 41 | 9 | 20 | 15 | 0.492 |
| 6 | cerel | 14.384 | 3.599 | 36 | 38 | 2 | 15 | 15 | 0.496 |
| 7 | Meriadoctor | 14.172 | 7.049 | 28 | 30 | 2 | 17 | 14 | 0.598 |
| 8 | AurebeshX | 13.910 | 0.841 | 22 | 51 | 29 | 19 | 16 | 0.379 |
| 9 | Lucassis | 13.820 | 5.757 | 23 | 27 | 4 | 16 | 13 | 0.639 |
| 10 | Telph | 13.396 | 3.767 | 31 | 40 | 9 | 14 | 13 | 0.446 |
| 11 | Dryad of the Cycle | 12.650 | 6.294 | 21 | 23 | 2 | 14 | 12 | 0.679 |
| 12 | Storm Crow Go | 12.000 | 8.909 | 12 | 12 | 0 | 12 | 12 | 1.000 |
| 13 | Xenon | 11.471 | 4.220 | 25 | 31 | 6 | 15 | 13 | 0.503 |
| 14 | Izzle42 | 11.133 | 6.902 | 20 | 20 | 0 | 13 | 10 | 0.689 |
| 15 | Ikorn | 11.124 | 3.112 | 40 | 40 | 0 | 12 | 5 | 0.360 |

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
| 9 | possibility-storm | 0.925 | 10 | 0 | 10 | 10 | 8 | 6.400 |
| 10 | Griffim | 0.900 | 5 | 0 | 5 | 4 | 4 | 3.232 |

## What the missed-month rule changes

The zero rule separates sustained participation from sparse hit-and-run records. ThePrimalPrime has 13 novel decks in 13 active months, but the 41-month window contains 28 missed months, so the main score is 4.35 and the rank is 26. AurebeshX has 22 submissions across 51 league months with 29 missed, so the 12-month whimsy is 0.84 (rank 221) even though the career whimsy of 13.91 ranks 8th. SuperYahoo, by contrast, submitted in all 30 months of their window and ranks 2nd. The monthly rate view is the purest expression of the zero rule, but it favors short records: H2ph is 3-for-3 and ranks 2nd on rate, yet 68th on the 12-month whimsy because three months is thin evidence.

## Most influential pioneers (top 10)

Whimsy is not only about being first; it is also about changing the metagame. This table counts later submissions of decks a player was first to submit. It uses the same qualified-player pool.

| Player | Decks pioneered | Later uses of those decks | Submissions | 12-month whimsy |
|---|---|---|---|---|
| aanginer | 9 | 113 | 13 | -0.617 |
| may | 8 | 104 | 30 | 1.763 |
| rubber ducko | 7 | 102 | 16 | -0.688 |
| OmneAurumNon | 6 | 94 | 14 | -0.471 |
| Sea-Kay | 20 | 93 | 42 | 5.662 |
| Aethus | 9 | 88 | 35 | 1.185 |
| TheNumberPie | 6 | 87 | 21 | 0.404 |
| Googy-Ham | 11 | 86 | 11 | -0.258 |
| Yabio | 13 | 84 | 33 | 1.470 |
| Trickpa | 13 | 84 | 22 | 0.774 |

## Submission threshold sensitivity

Scores are unchanged by the threshold; the threshold only changes who is eligible to appear. The current cutoff is 2 submissions, which leaves 1,411 ranked players. Lowering it to 1 would admit 1,053 one-submission players, whose scores are not evidence of a repeatable whimsy record.

| Threshold | Ranked players | Top 3 |
|---|---:|---|
| None (1+) | 2,464 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.05) |
| >= 2 | 1,411 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.05) |
| >= 3 | 1,004 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.05) |
| >= 5 | 614 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.05) |
| >= 10 | 280 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.05) |

Across these thresholds the top 10 is not stable. The practical effect is mostly on the size and noise of the mid-table: 1,053 players have exactly one submission, and their scores are not evidence of a repeatable whimsy record.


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
4. **Monthly player aggregation.** For each player, the timeline runs from their first submission month through the latest data month. A month with a submission has that submission's novelty; a month without one has novelty 0. Months before the first submission are excluded. Each month gets `w = 0.5 ** (months_ago / 12)`. The main score is the 95% one-sided lower bound on the weighted monthly sum. For independent months with common variance, the standard error is `SD(monthly_score) * sqrt(sum(w^2))`; the effective sample size is `(sum(w)^2) / sum(w^2)`. The career whimsy uses the unweighted `sum(monthly_score) - 1.645 * SD(monthly_score) * sqrt(months)`.
5. **Tie-breakers.** Ties are broken by solo novel deck count, total novel deck count, weighted monthly average, submission count, then username. The career view uses the unweighted monthly average; the rate view uses monthly average first.
6. **League tier.** Each player's tier is the first word of their most recent league group. It reflects where the player is now, not their most frequent group or a whimsy-based promotion.

## Caveats and design choices

- **Exact deck identity.** Two decks that differ by even one card are treated as different decks. This matches the brief's 'that deck' wording, but it means small card substitutions count as whimsy.
- **Same-month co-discovery.** If several players submit the same new deck in the same month, the joint novel deck's 1.5 total credit is split equally rather than given in full to each player. Solo novel decks remain worth 1.0, so a solo novel deck is still the best single-submission score. Only 6.8% of decks had more than one submitter in their first month.
- **Missed months.** The monthly window uses the months in which the league had submissions. A month with submissions but none from the player is a zero, so inactivity is penalized. Months before the player's first submission are excluded; the workbook does not show league membership before that first submission.
- **Recency choice.** The 12-month half-life is a deliberate current-form choice. The career view is unweighted and favors early pioneers because the card pool was smaller.
- **Weighted uncertainty.** The weighted standard error assumes independent monthly observations with common variance. That is a conservative approximation, not an exact confidence interval; novelty is bounded and player behavior changes.
- **All leagues included.** Novice, Aspirant, Contender, and Exemplar submissions are pooled. The `current_group` column in the player CSV gives each player's most recent league group.
- **No legality filter.** Decks are scored as submitted. Cards that were banned later are not removed retroactively.

## Files

- `output/player_innovation_ranking.csv` — one row per player, with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission, with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck, with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and novel share by month.
- `output/top_innovators.png` and `output/top_career_innovators.png` — charts.

At the deck level, 4,439 decks first appeared across 5,141 first-month submissions (49.4% of all submissions). Of those, 4,137 were solo novel decks. Total novel-deck credit is 4,590: 1.0 for each solo novel deck and 1.5 for each joint novel deck in total. The median submission had 1 prior use.
