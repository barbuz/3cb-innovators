# 3 Card Blind — Player Innovation Ranking

Data snapshot: **10,407 submissions** from **2,464 players** across **51 monthly periods** (August 2022 – November 2026). **4,439 distinct decks** were submitted. The busiest month was August 2025 with 367 submissions.

## How the ranking works

Each row in the source data is a player-month submission of a three-card deck. For every submission I count how many earlier-month submissions used the exact same three-card list. A deck that had never appeared before is maximally innovative; a deck that had already been submitted many times is not.

- **Deck novelty.** A solo debut is worth `1.0`. A joint debut is worth `1.5` in total, split equally among everyone who submitted that deck in its debut month. A later submission is worth `1 / (prior_uses + current_month_submissions)`, where `prior_uses` counts submissions of the same deck in strictly earlier months and `current_month_submissions` includes the submission itself.
- **Main innovation score.** The primary score is a 12-month weighted lower bound: `sum(w_i * novelty_i) - 1.645 * SD(novelty) * sqrt(sum(w_i^2))`, where `w_i = 0.5 ** (months_ago / 12)`. The standard error uses the weights, not raw submission count.
- **Career total.** The unweighted version, `sum(novelty) - 1.645 * SD(novelty) * sqrt(submissions)`, is kept as a secondary view for long-run contribution.
- Players need at least **2 submissions** to be ranked. That leaves **1,411 qualified players** out of 2,464.

## Innovation ranking (12-month half-life, top 25)

| Rank | Player | 12-month score | Career score | Submissions | Debut decks | Solo debuts | Avg prior uses | Effective subs |
|---|---|---|---|---|---|---|---|---|
| 1 | Storm Crow Go | 8.909 | 12.000 | 12 | 12 | 12 | 0.000 | 11.545 |
| 2 | SuperYahoo | 7.903 | 17.781 | 30 | 17 | 16 | 2.067 | 24.229 |
| 3 | Meriadoctor | 7.191 | 14.464 | 28 | 17 | 14 | 5.214 | 22.658 |
| 4 | ChesseTheWasp | 6.950 | 19.056 | 31 | 17 | 17 | 1.065 | 21.825 |
| 5 | Izzle42 | 6.902 | 11.133 | 20 | 13 | 10 | 0.700 | 18.042 |
| 6 | ThePrimalPrime | 6.690 | 13.000 | 13 | 13 | 13 | 0.000 | 8.629 |
| 7 | Dryad of the Cycle | 6.605 | 13.174 | 21 | 14 | 12 | 0.524 | 18.207 |
| 8 | possibility-storm | 6.400 | 8.372 | 10 | 10 | 8 | 0.000 | 9.734 |
| 9 | Lucassis | 6.353 | 14.716 | 23 | 16 | 13 | 0.739 | 19.217 |
| 10 | Sea-Kay | 5.662 | 17.501 | 42 | 20 | 11 | 2.452 | 29.009 |
| 11 | Mercury Mercury | 5.615 | 6.961 | 9 | 8 | 7 | 0.222 | 8.805 |
| 12 | Jank Collector | 5.518 | 12.510 | 15 | 13 | 13 | 0.200 | 12.722 |
| 13 | JoMo | 5.291 | 8.438 | 13 | 9 | 8 | 0.462 | 12.231 |
| 14 | Cyrcle | 5.181 | 9.873 | 25 | 13 | 11 | 6.440 | 19.903 |
| 15 | Arctuiss | 5.145 | 11.521 | 17 | 12 | 11 | 0.412 | 13.021 |
| 16 | Books | 5.125 | 9.659 | 23 | 12 | 10 | 4.478 | 18.955 |
| 17 | spideroi | 5.046 | 11.133 | 34 | 12 | 11 | 5.676 | 26.111 |
| 18 | yumyum36 | 5.034 | 16.496 | 32 | 20 | 15 | 1.875 | 22.847 |
| 19 | N | 5.010 | 6.916 | 15 | 10 | 9 | 2.133 | 13.955 |
| 20 | Ploop102 | 4.978 | 7.931 | 25 | 10 | 7 | 4.080 | 21.410 |
| 21 | calendardays | 4.939 | 8.000 | 8 | 8 | 8 | 0.000 | 7.863 |
| 22 | Xenon | 4.883 | 12.154 | 25 | 15 | 13 | 2.920 | 20.077 |
| 23 | shamu | 4.847 | 6.840 | 12 | 9 | 7 | 0.833 | 11.545 |
| 24 | Qvaak | 4.818 | 15.818 | 35 | 20 | 15 | 3.429 | 26.205 |
| 25 | nitemice | 4.818 | 10.678 | 12 | 11 | 11 | 0.083 | 11.065 |

## Career total (unweighted, top 15)

This is the original all-time view: every submission counts equally, so it rewards early pioneers and long careers. The 12-month score is the main ranking; this table is context.

| Rank | Player | Career score | 12-month score | Submissions | Debut decks | Solo debuts | Avg novelty |
|---|---|---|---|---|---|---|---|
| 1 | ChesseTheWasp | 19.056 | 6.950 | 31 | 17 | 17 | 0.714 |
| 2 | SuperYahoo | 17.781 | 7.903 | 30 | 17 | 16 | 0.700 |
| 3 | AurebeshX | 17.653 | 2.801 | 22 | 19 | 16 | 0.879 |
| 4 | Sea-Kay | 17.501 | 5.662 | 42 | 20 | 11 | 0.508 |
| 5 | yumyum36 | 16.496 | 5.034 | 32 | 20 | 15 | 0.630 |
| 6 | Qvaak | 15.818 | 4.818 | 35 | 20 | 15 | 0.565 |
| 7 | Lucassis | 14.716 | 6.353 | 23 | 16 | 13 | 0.750 |
| 8 | cerel | 14.546 | 3.774 | 36 | 15 | 15 | 0.523 |
| 9 | Meriadoctor | 14.464 | 7.191 | 28 | 17 | 14 | 0.640 |
| 10 | Telph | 14.175 | 4.051 | 31 | 14 | 13 | 0.575 |
| 11 | NimonaTheOozeDragon | 13.237 | 2.052 | 15 | 14 | 14 | 0.956 |
| 12 | Dryad of the Cycle | 13.174 | 6.605 | 21 | 14 | 12 | 0.744 |
| 13 | Draper | 13.103 | 2.176 | 23 | 14 | 14 | 0.703 |
| 14 | ThePrimalPrime | 13.000 | 6.690 | 13 | 13 | 13 | 1.000 |
| 15 | Tarvis | 12.988 | 1.230 | 19 | 15 | 13 | 0.804 |

## Highest innovation rate (top 10, minimum 2 submissions)

The main score rewards volume as well as novelty. This view instead ranks by average novelty per submission, which favors players who almost always bring something new.

| Rank | Player | Avg novelty | Submissions | Debut decks | Solo debuts | Avg prior uses | 12-month score |
|---|---|---|---|---|---|---|---|
| 1 | ThePrimalPrime | 1.000 | 13 | 13 | 13 | 0.000 | 6.690 |
| 2 | Storm Crow Go | 1.000 | 12 | 12 | 12 | 0.000 | 8.909 |
| 3 | Mr Meow Meow | 1.000 | 11 | 11 | 11 | 0.000 | 2.639 |
| 4 | The Tavernkeep | 1.000 | 10 | 10 | 10 | 0.000 | 3.278 |
| 5 | Cxckoala | 1.000 | 8 | 8 | 8 | 0.000 | 1.235 |
| 6 | calendardays | 1.000 | 8 | 8 | 8 | 0.000 | 4.939 |
| 7 | robbylava | 1.000 | 8 | 8 | 8 | 0.000 | 0.560 |
| 8 | ApexPredator | 1.000 | 7 | 7 | 7 | 0.000 | 0.989 |
| 9 | Knose | 1.000 | 6 | 6 | 6 | 0.000 | 1.888 |
| 10 | ManzanAutentica | 1.000 | 6 | 6 | 6 | 0.000 | 4.649 |

## Most influential pioneers (top 10)

Innovation is not only about being first; it is also about changing the metagame. This table counts later submissions of decks a player was first to submit. It uses the same qualified-player pool.

| Player | Decks pioneered | Later uses of those decks | Submissions | 12-month score |
|---|---|---|---|---|
| aanginer | 9 | 113 | 13 | 0.948 |
| may | 8 | 104 | 30 | 2.391 |
| rubber ducko | 7 | 102 | 16 | 0.571 |
| OmneAurumNon | 6 | 94 | 14 | 0.608 |
| Sea-Kay | 20 | 93 | 42 | 5.662 |
| Aethus | 9 | 88 | 35 | 1.750 |
| TheNumberPie | 6 | 87 | 21 | 0.919 |
| Googy-Ham | 11 | 86 | 11 | 1.718 |
| Trickpa | 13 | 84 | 22 | 1.915 |
| Yabio | 13 | 84 | 33 | 1.873 |

## Submission threshold sensitivity

Scores are unchanged by the threshold; the threshold only changes who is eligible to appear. The current cutoff is 2 submissions, which leaves 1,411 ranked players. Lowering it to 1 would admit 1,053 one-submission players, whose scores are not evidence of a repeatable innovation record.

| Threshold | Ranked players | Top 3 |
|---|---:|---|
| None (1+) | 2,464 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.19) |
| >= 2 | 1,411 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.19) |
| >= 3 | 1,004 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.19) |
| >= 5 | 614 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.19) |
| >= 10 | 280 | Storm Crow Go (8.91); SuperYahoo (7.90); Meriadoctor (7.19) |

Across these thresholds the top 10 is unchanged. The practical effect is mostly on the size and noise of the mid-table: 1,053 players have exactly one submission, and their scores are not evidence of a repeatable innovation record.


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
3. **Per-deck novelty.** A solo debut is worth 1.0. A joint debut is worth 1.5 in total, split equally among the k players who submitted it that month. A later submission is worth `1 / (prior_uses + current_month_submissions)`: for example, 0.5 after one earlier-month use if submitted alone that month, or 0.1 if nine other players also submit it that month. This keeps the best single-submission score at 1.0, gives joint discoverers a modest bonus, and prevents later copies from being worth more than a joint debut.
4. **Weighted player aggregation.** Each submission gets `w = 0.5 ** (months_ago / 12)`. The main score is the 95% one-sided lower bound on the weighted sum. For independent submissions with common variance, the standard error is `SD(novelty) * sqrt(sum(w^2))`; the effective sample size is `(sum(w)^2) / sum(w^2)`. The career score uses the unweighted `sum(novelty) - 1.645 * SD(novelty) * sqrt(n)`.
5. **Tie-breakers.** Ties are broken by solo debut count, total debut count, weighted average novelty, submission count, then username. The career view uses unweighted average novelty; the rate view uses average novelty first.
6. **League tier.** Each player's tier is the first word of their most recent league group. It reflects where the player is now, not their most frequent group or an innovation-based promotion.

## Caveats and design choices

- **Exact deck identity.** Two decks that differ by even one card are treated as different decks. This matches the brief's 'that deck' wording, but it means small card substitutions count as innovation.
- **Same-month co-discovery.** If several players submit the same new deck in the same month, the joint debut's 1.5 total credit is split equally rather than given in full to each player. Solo debuts remain worth 1.0, so a solo debut is still the best single-submission score. Only 6.8% of decks had more than one debut-month submitter.
- **Recency choice.** The 12-month half-life is a deliberate current-form choice. The career view is unweighted and favors early pioneers because the card pool was smaller.
- **Weighted uncertainty.** The weighted standard error assumes independent submissions with common variance. That is a conservative approximation, not an exact confidence interval; novelty is bounded and player behavior changes.
- **All leagues included.** Novice, Aspirant, Contender, and Exemplar submissions are pooled. The `current_group` column in the player CSV gives each player's most recent league group.
- **No legality filter.** Decks are scored as submitted. Cards that were banned later are not removed retroactively.

## Files

- `output/player_innovation_ranking.csv` — one row per player, with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission, with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck, with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and debut share by month.
- `output/top_innovators.png` and `output/top_career_innovators.png` — charts.

At the deck level, 4,439 decks debuted across 5,141 debut-month submissions (49.4% of all submissions). Of those, 4,137 were solo debuts. Total debut credit is 4,590: 1.0 for each solo debut and 1.5 for each joint-debut deck in total. The median submission had 1 prior use.
