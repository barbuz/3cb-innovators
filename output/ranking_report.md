# 3 Card Blind — Player Innovation Ranking

Data snapshot: **10,407 submissions** from **2,464 players** across **51 monthly periods** (August 2022 – November 2026). **4,439 distinct decks** were submitted. The busiest month was August 2025 with 367 submissions.

## How the ranking works

Each row in the source data is a player-month submission of a three-card deck. For every submission I count how many earlier-month submissions used the exact same three-card list. A deck that had never appeared before is maximally innovative; a deck that had already been submitted many times is not.

- **Deck novelty.** A deck's debut month is worth one unit of novelty credit, split equally among everyone who submitted that deck in its debut month. A later submission is worth `1 / (1 + prior_uses)`, where `prior_uses` counts submissions of the same deck in strictly earlier months by any player.
- **Main innovation score.** The primary score is a 12-month weighted lower bound: `sum(w_i * novelty_i) - 1.645 * SD(novelty) * sqrt(sum(w_i^2))`, where `w_i = 0.5 ** (months_ago / 12)`. The standard error uses the weights, not raw submission count.
- **Career total.** The unweighted version, `sum(novelty) - 1.645 * SD(novelty) * sqrt(submissions)`, is kept as a secondary view for long-run contribution.
- Players need at least **2 submissions** to be ranked. That leaves **1,411 qualified players** out of 2,464.

## Innovation ranking (12-month half-life, top 25)

| Rank | Player | 12-month score | Career score | Submissions | Debut decks | Solo debuts | Avg prior uses | Effective subs |
|---|---|---|---|---|---|---|---|---|
| 1 | Storm Crow Go | 8.909 | 12.000 | 12 | 12 | 12 | 0.000 | 11.545 |
| 2 | SuperYahoo | 7.844 | 17.594 | 30 | 17 | 16 | 2.067 | 24.229 |
| 3 | Meriadoctor | 7.162 | 14.182 | 28 | 17 | 14 | 5.214 | 22.658 |
| 4 | ChesseTheWasp | 6.950 | 19.056 | 31 | 17 | 17 | 1.065 | 21.825 |
| 5 | Izzle42 | 6.848 | 11.157 | 20 | 13 | 10 | 0.700 | 18.042 |
| 6 | Dryad of the Cycle | 6.713 | 13.255 | 21 | 14 | 12 | 0.524 | 18.207 |
| 7 | ThePrimalPrime | 6.690 | 13.000 | 13 | 13 | 13 | 0.000 | 8.629 |
| 8 | Lucassis | 6.057 | 14.002 | 23 | 16 | 13 | 0.739 | 19.217 |
| 9 | Sea-Kay | 5.723 | 17.295 | 42 | 20 | 11 | 2.452 | 29.009 |
| 10 | possibility-storm | 5.662 | 7.538 | 10 | 10 | 8 | 0.000 | 9.734 |
| 11 | spideroi | 5.602 | 12.609 | 34 | 12 | 11 | 5.676 | 26.111 |
| 12 | Jank Collector | 5.518 | 12.510 | 15 | 13 | 13 | 0.200 | 12.722 |
| 13 | N | 5.414 | 7.523 | 15 | 10 | 9 | 2.133 | 13.955 |
| 14 | Cyrcle | 5.357 | 9.931 | 25 | 13 | 11 | 6.440 | 19.903 |
| 15 | Ploop102 | 5.297 | 8.928 | 25 | 10 | 7 | 4.080 | 21.410 |
| 16 | JoMo | 5.286 | 8.436 | 13 | 9 | 8 | 0.462 | 12.231 |
| 17 | Mercury Mercury | 5.283 | 6.547 | 9 | 8 | 7 | 0.222 | 8.805 |
| 18 | Arctuiss | 5.171 | 11.521 | 17 | 12 | 11 | 0.412 | 13.021 |
| 19 | Books | 5.114 | 10.024 | 23 | 12 | 10 | 4.478 | 18.955 |
| 20 | yumyum36 | 4.972 | 16.114 | 32 | 20 | 15 | 1.875 | 22.847 |
| 21 | calendardays | 4.939 | 8.000 | 8 | 8 | 8 | 0.000 | 7.863 |
| 22 | Reptare | 4.888 | 7.109 | 19 | 8 | 7 | 4.000 | 17.302 |
| 23 | Xenon | 4.858 | 12.074 | 25 | 15 | 13 | 2.920 | 20.077 |
| 24 | nitemice | 4.818 | 10.678 | 12 | 11 | 11 | 0.083 | 11.065 |
| 25 | Brangus | 4.808 | 7.145 | 13 | 9 | 7 | 0.538 | 12.425 |

## Career total (unweighted, top 15)

This is the original all-time view: every submission counts equally, so it rewards early pioneers and long careers. The 12-month score is the main ranking; this table is context.

| Rank | Player | Career score | 12-month score | Submissions | Debut decks | Solo debuts | Avg novelty |
|---|---|---|---|---|---|---|---|
| 1 | ChesseTheWasp | 19.056 | 6.950 | 31 | 17 | 17 | 0.714 |
| 2 | SuperYahoo | 17.594 | 7.844 | 30 | 17 | 16 | 0.694 |
| 3 | Sea-Kay | 17.295 | 5.723 | 42 | 20 | 11 | 0.497 |
| 4 | AurebeshX | 16.959 | 2.725 | 22 | 19 | 16 | 0.856 |
| 5 | yumyum36 | 16.114 | 4.972 | 32 | 20 | 15 | 0.616 |
| 6 | Qvaak | 15.737 | 4.781 | 35 | 20 | 15 | 0.561 |
| 7 | cerel | 14.856 | 3.887 | 36 | 15 | 15 | 0.530 |
| 8 | Meriadoctor | 14.182 | 7.162 | 28 | 17 | 14 | 0.630 |
| 9 | Telph | 14.159 | 4.191 | 31 | 14 | 13 | 0.573 |
| 10 | Lucassis | 14.002 | 6.057 | 23 | 16 | 13 | 0.724 |
| 11 | Draper | 13.838 | 2.269 | 23 | 14 | 14 | 0.728 |
| 12 | Dryad of the Cycle | 13.255 | 6.713 | 21 | 14 | 12 | 0.745 |
| 13 | NimonaTheOozeDragon | 13.237 | 2.052 | 15 | 14 | 14 | 0.956 |
| 14 | ThePrimalPrime | 13.000 | 6.690 | 13 | 13 | 13 | 1.000 |
| 15 | spideroi | 12.609 | 5.602 | 34 | 12 | 11 | 0.481 |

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
| aanginer | 9 | 113 | 13 | 0.954 |
| may | 8 | 104 | 30 | 2.609 |
| rubber ducko | 7 | 102 | 16 | 0.640 |
| OmneAurumNon | 6 | 94 | 14 | 0.647 |
| Sea-Kay | 20 | 93 | 42 | 5.723 |
| Aethus | 9 | 88 | 35 | 1.969 |
| TheNumberPie | 6 | 87 | 21 | 1.332 |
| Googy-Ham | 11 | 86 | 11 | 1.694 |
| Trickpa | 13 | 84 | 22 | 2.229 |
| Yabio | 13 | 84 | 33 | 1.976 |

## Submission threshold sensitivity

Scores are unchanged by the threshold; the threshold only changes who is eligible to appear. The current cutoff is 2 submissions, which leaves 1,411 ranked players. Lowering it to 1 would admit 1,053 one-submission players, whose scores are not evidence of a repeatable innovation record.

| Threshold | Ranked players | Top 3 |
|---|---:|---|
| None (1+) | 2,464 | Storm Crow Go (8.91); SuperYahoo (7.84); Meriadoctor (7.16) |
| >= 2 | 1,411 | Storm Crow Go (8.91); SuperYahoo (7.84); Meriadoctor (7.16) |
| >= 3 | 1,004 | Storm Crow Go (8.91); SuperYahoo (7.84); Meriadoctor (7.16) |
| >= 5 | 614 | Storm Crow Go (8.91); SuperYahoo (7.84); Meriadoctor (7.16) |
| >= 10 | 280 | Storm Crow Go (8.91); SuperYahoo (7.84); Meriadoctor (7.16) |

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
3. **Per-deck novelty.** A deck's debut month is worth 1.0 unit of credit in total, split equally among the k players who submitted it that month. A later submission is worth `1 / (1 + prior_uses)`: 0.5 after one earlier-month use, 0.33 after two, and so on. Splitting the debut credit keeps a deck's total first-credit at exactly 1.0 and avoids rewarding a crowd that copies a new deck in its debut month.
4. **Weighted player aggregation.** Each submission gets `w = 0.5 ** (months_ago / 12)`. The main score is the 95% one-sided lower bound on the weighted sum. For independent submissions with common variance, the standard error is `SD(novelty) * sqrt(sum(w^2))`; the effective sample size is `(sum(w)^2) / sum(w^2)`. The career score uses the unweighted `sum(novelty) - 1.645 * SD(novelty) * sqrt(n)`.
5. **Tie-breakers.** Ties are broken by solo debut count, total debut count, weighted average novelty, submission count, then username. The career view uses unweighted average novelty; the rate view uses average novelty first.

## Caveats and design choices

- **Exact deck identity.** Two decks that differ by even one card are treated as different decks. This matches the brief's 'that deck' wording, but it means small card substitutions count as innovation.
- **Same-month co-discovery.** If several players submit the same new deck in the same month, the debut credit is split equally rather than given in full to each player. Only 6.8% of decks had more than one debut-month submitter, so this affects a small share of the data.
- **Recency choice.** The 12-month half-life is a deliberate current-form choice. The career view is unweighted and favors early pioneers because the card pool was smaller.
- **Weighted uncertainty.** The weighted standard error assumes independent submissions with common variance. That is a conservative approximation, not an exact confidence interval; novelty is bounded and player behavior changes.
- **All leagues included.** Novice, Aspirant, Contender, and Exemplar submissions are pooled. The `primary_group` column in the player CSV lets you slice by league.
- **No legality filter.** Decks are scored as submitted. Cards that were banned later are not removed retroactively.

## Files

- `output/player_innovation_ranking.csv` — one row per player, with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission, with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck, with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and debut share by month.
- `output/top_innovators.png` and `output/top_career_innovators.png` — charts.

At the deck level, 4,439 decks debuted across 5,141 debut-month submissions (49.4% of all submissions). Of those, 4,137 were solo debuts. Total debut credit is 4,439, equal to the number of distinct decks. The median submission had 1 prior use.
