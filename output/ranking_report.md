# 3 Card Blind — Player Innovation Ranking

Data snapshot: **10,407 submissions** from **2,464 players** across **51 monthly periods** (August 2022 – November 2026). **4,439 distinct decks** were submitted. The busiest month was August 2025 with 367 submissions.

## How the ranking works

Each row in the source data is a player-month submission of a three-card deck. For every submission I count how many earlier-month submissions used the exact same three-card list. A deck that had never appeared before is maximally innovative; a deck that had already been submitted many times is not.

- **Deck novelty.** A solo debut is worth `1.0`. A joint debut is worth `1.5` in total, split equally among everyone who submitted that deck in its debut month. A later submission is worth `1 / (prior_uses + current_month_submissions)`, where `prior_uses` counts submissions of the same deck in strictly earlier months and `current_month_submissions` includes the submission itself.
- **Primary score: smoothed novelty rate.** Each player gets a 12-month weighted novelty rate, `sum(w_i * novelty_i) / sum(w_i)`, where `w_i = 0.5 ** (months_ago / 12)`. That rate is shrunk toward the global weighted mean using an empirical Bayes prior. The prior strength is estimated from the between-player variance after subtracting expected sampling noise, so small samples are pulled toward the average instead of being treated as proven extremes.
- **Conservative score.** The previous lower bound, `sum(w_i * novelty_i) - 1.645 * SD(novelty) * sqrt(sum(w_i^2))`, is kept as a secondary view. It measures accumulated weighted novelty, not a rate, so it can be negative for low-volume players.
- **Career total.** The unweighted lower bound, `sum(novelty) - 1.645 * SD(novelty) * sqrt(submissions)`, is kept as a secondary view for long-run contribution.
- Players need at least **2 submissions** to be ranked. That leaves **1,411 qualified players** out of 2,464.

## Smoothed innovation rate (12-month half-life, top 25)

The primary ranking estimates each player's underlying novelty rate. It uses a 12-month half-life and empirical Bayes shrinkage toward the global weighted mean. A player with many independent first discoveries rises; a player with a small, lucky sample is pulled back toward the average.

The fitted prior mean is **0.501**, the prior strength is **9.52 effective submissions**, the pooled within-player variance is **0.118**, and the estimated between-player variance is **0.024**.

| Rank | Player | Smoothed rate | Raw weighted rate | Conservative | Submissions | Debut decks | Solo debuts | Avg prior uses | Effective subs |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Storm Crow Go | 0.742 | 1.000 | 8.909 | 12 | 12 | 12 | 0.000 | 11.545 |
| 2 | ThePrimalPrime | 0.707 | 1.000 | 6.690 | 13 | 13 | 13 | 0.000 | 8.629 |
| 3 | possibility-storm | 0.684 | 0.908 | 6.400 | 10 | 10 | 8 | 0.000 | 9.734 |
| 4 | Jank Collector | 0.675 | 0.925 | 5.518 | 15 | 13 | 13 | 0.200 | 12.722 |
| 5 | Mercury Mercury | 0.675 | 0.903 | 5.615 | 9 | 8 | 7 | 0.222 | 8.805 |
| 6 | calendardays | 0.672 | 1.000 | 4.939 | 8 | 8 | 8 | 0.000 | 7.863 |
| 7 | ManzanAutentica | 0.665 | 1.000 | 4.649 | 6 | 6 | 6 | 0.000 | 5.942 |
| 8 | nitemice | 0.662 | 0.937 | 4.818 | 12 | 11 | 11 | 0.083 | 11.065 |
| 9 | mr_powerup | 0.661 | 0.930 | 4.604 | 10 | 9 | 9 | 0.200 | 8.427 |
| 10 | Ani | 0.656 | 0.922 | 4.607 | 10 | 9 | 8 | 0.100 | 9.734 |
| 11 | I'm_Bad_at_Chess | 0.656 | 1.000 | 4.275 | 5 | 5 | 5 | 0.000 | 4.949 |
| 12 | Proxymulacrum | 0.647 | 0.887 | 4.176 | 10 | 9 | 8 | 0.600 | 8.888 |
| 13 | SpaceDragon00 | 0.635 | 0.879 | 3.631 | 6 | 5 | 5 | 0.333 | 5.942 |
| 14 | korvtraktor | 0.632 | 0.915 | 3.409 | 6 | 5 | 5 | 0.167 | 5.942 |
| 15 | The Tavernkeep | 0.629 | 1.000 | 3.278 | 10 | 10 | 10 | 0.000 | 5.797 |
| 16 | KingKirby | 0.629 | 1.000 | 3.275 | 4 | 4 | 4 | 0.000 | 3.983 |
| 17 | Sakurion | 0.627 | 0.810 | 4.069 | 8 | 6 | 6 | 0.500 | 7.863 |
| 18 | Poulpemystique | 0.626 | 0.867 | 3.574 | 6 | 5 | 4 | 0.167 | 5.942 |
| 19 | Vegeta | 0.625 | 0.804 | 3.948 | 8 | 6 | 6 | 0.875 | 7.863 |
| 20 | RhysticRemora | 0.625 | 0.885 | 3.425 | 10 | 8 | 8 | 0.200 | 7.225 |
| 21 | Griffim | 0.625 | 0.888 | 3.232 | 5 | 4 | 4 | 0.200 | 4.967 |
| 22 | JoMo | 0.620 | 0.751 | 5.291 | 13 | 9 | 8 | 0.462 | 12.231 |
| 23 | Shadfillet | 0.620 | 0.888 | 3.050 | 5 | 5 | 4 | 0.000 | 4.967 |
| 24 | Rrrrrrrrrrrrrrrrrrrr | 0.620 | 0.888 | 3.050 | 5 | 4 | 4 | 0.200 | 4.967 |
| 25 | ThinkYouCanJank? | 0.620 | 1.000 | 2.970 | 5 | 5 | 5 | 0.000 | 4.891 |

The smoothed-rate top 25 and the conservative-score top 25 overlap on **8 players**. The two metrics answer different questions: the smoothed rate asks how often a player finds something new; the conservative score asks how much weighted novelty they accumulated.

## Conservative lower bound (top 10)

This is the previous primary score, retained for comparison. It is a lower bound on a weighted total, so it rewards volume and can go negative for players with few submissions.

| Rank | Player | Conservative score | Smoothed rate | Submissions | Debut decks | Solo debuts |
|---|---|---|---|---|---|---|
| 1 | Storm Crow Go | 8.909 | 0.742 | 12 | 12 | 12 |
| 2 | SuperYahoo | 7.903 | 0.597 | 30 | 17 | 16 |
| 3 | Meriadoctor | 7.191 | 0.594 | 28 | 17 | 14 |
| 4 | ChesseTheWasp | 6.950 | 0.599 | 31 | 17 | 17 |
| 5 | Izzle42 | 6.902 | 0.615 | 20 | 13 | 10 |
| 6 | ThePrimalPrime | 6.690 | 0.707 | 13 | 13 | 13 |
| 7 | Dryad of the Cycle | 6.605 | 0.599 | 21 | 14 | 12 |
| 8 | possibility-storm | 6.400 | 0.684 | 10 | 10 | 8 |
| 9 | Lucassis | 6.353 | 0.601 | 23 | 16 | 13 |
| 10 | Sea-Kay | 5.662 | 0.475 | 42 | 20 | 11 |

## Career total (unweighted, top 15)

This is the original all-time view: every submission counts equally, so it rewards early pioneers and long careers. The smoothed rate is the main ranking; this table is context.

| Rank | Player | Career score | Smoothed rate | Submissions | Debut decks | Solo debuts | Avg novelty |
|---|---|---|---|---|---|---|---|
| 1 | ChesseTheWasp | 19.056 | 0.599 | 31 | 17 | 17 | 0.714 |
| 2 | SuperYahoo | 17.781 | 0.597 | 30 | 17 | 16 | 0.700 |
| 3 | AurebeshX | 17.653 | 0.608 | 22 | 19 | 16 | 0.879 |
| 4 | Sea-Kay | 17.501 | 0.475 | 42 | 20 | 11 | 0.508 |
| 5 | yumyum36 | 16.496 | 0.514 | 32 | 20 | 15 | 0.630 |
| 6 | Qvaak | 15.818 | 0.467 | 35 | 20 | 15 | 0.565 |
| 7 | Lucassis | 14.716 | 0.601 | 23 | 16 | 13 | 0.750 |
| 8 | cerel | 14.546 | 0.442 | 36 | 15 | 15 | 0.523 |
| 9 | Meriadoctor | 14.464 | 0.594 | 28 | 17 | 14 | 0.640 |
| 10 | Telph | 14.175 | 0.481 | 31 | 14 | 13 | 0.575 |
| 11 | NimonaTheOozeDragon | 13.237 | 0.592 | 15 | 14 | 14 | 0.956 |
| 12 | Dryad of the Cycle | 13.174 | 0.599 | 21 | 14 | 12 | 0.744 |
| 13 | Draper | 13.103 | 0.561 | 23 | 14 | 14 | 0.703 |
| 14 | ThePrimalPrime | 13.000 | 0.707 | 13 | 13 | 13 | 1.000 |
| 15 | Tarvis | 12.988 | 0.541 | 19 | 15 | 13 | 0.804 |

## Unweighted novelty rate (top 10, minimum 2 submissions)

This diagnostic ignores recency and empirical Bayes shrinkage. It is the raw average novelty per submission, which favors players who almost always bring something new but can overrate small samples.

| Rank | Player | Avg novelty | Submissions | Debut decks | Solo debuts | Avg prior uses | Smoothed rate |
|---|---|---|---|---|---|---|---|
| 1 | ThePrimalPrime | 1.000 | 13 | 13 | 13 | 0.000 | 0.707 |
| 2 | Storm Crow Go | 1.000 | 12 | 12 | 12 | 0.000 | 0.742 |
| 3 | Mr Meow Meow | 1.000 | 11 | 11 | 11 | 0.000 | 0.609 |
| 4 | The Tavernkeep | 1.000 | 10 | 10 | 10 | 0.000 | 0.629 |
| 5 | Cxckoala | 1.000 | 8 | 8 | 8 | 0.000 | 0.558 |
| 6 | calendardays | 1.000 | 8 | 8 | 8 | 0.000 | 0.672 |
| 7 | robbylava | 1.000 | 8 | 8 | 8 | 0.000 | 0.529 |
| 8 | ApexPredator | 1.000 | 7 | 7 | 7 | 0.000 | 0.548 |
| 9 | Knose | 1.000 | 6 | 6 | 6 | 0.000 | 0.584 |
| 10 | ManzanAutentica | 1.000 | 6 | 6 | 6 | 0.000 | 0.665 |

## Most influential pioneers (top 10)

Innovation is not only about being first; it is also about changing the metagame. This table counts later submissions of decks a player was first to submit. It uses the same qualified-player pool.

| Player | Decks pioneered | Later uses of those decks | Submissions | Smoothed rate |
|---|---|---|---|---|
| aanginer | 9 | 113 | 13 | 0.530 |
| may | 8 | 104 | 30 | 0.444 |
| rubber ducko | 7 | 102 | 16 | 0.480 |
| OmneAurumNon | 6 | 94 | 14 | 0.474 |
| Sea-Kay | 20 | 93 | 42 | 0.475 |
| Aethus | 9 | 88 | 35 | 0.392 |
| TheNumberPie | 6 | 87 | 21 | 0.393 |
| Googy-Ham | 11 | 86 | 11 | 0.578 |
| Trickpa | 13 | 84 | 22 | 0.498 |
| Yabio | 13 | 84 | 33 | 0.382 |

## Submission threshold sensitivity

Scores are unchanged by the threshold; the threshold only changes who is eligible to appear. The current cutoff is 2 submissions, which leaves 1,411 ranked players. Lowering it to 1 would admit 1,053 one-submission players, whose scores are not evidence of a repeatable innovation record.

| Threshold | Ranked players | Top 3 |
|---|---:|---|
| None (1+) | 2,464 | Storm Crow Go (0.742); ThePrimalPrime (0.707); possibility-storm (0.684) |
| >= 2 | 1,411 | Storm Crow Go (0.742); ThePrimalPrime (0.707); possibility-storm (0.684) |
| >= 3 | 1,004 | Storm Crow Go (0.742); ThePrimalPrime (0.707); possibility-storm (0.684) |
| >= 5 | 614 | Storm Crow Go (0.742); ThePrimalPrime (0.707); possibility-storm (0.684) |
| >= 10 | 280 | Storm Crow Go (0.742); ThePrimalPrime (0.707); possibility-storm (0.684) |

Across these thresholds the top 10 is not stable. The practical effect is mostly on the size and noise of the mid-table: 1,053 players have exactly one submission, and their scores are not evidence of a repeatable innovation record.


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
4. **Empirical Bayes smoothing.** Each submission gets `w = 0.5 ** (months_ago / 12)`. A player's raw weighted rate is `sum(w * novelty) / sum(w)`. The smoothed rate is `(sum(w * novelty) + mu * k) / (sum(w) + k)`, where `mu` is the global weighted mean and `k` is the prior strength in effective-submission units. I estimate `k` by moment matching on qualified players: `between_variance = (mean((raw_rate - mu)^2) - mu * (1 - mu) * mean(1 / n_eff)) / (1 - mean(1 / n_eff))`, then `k = mu * (1 - mu) / between_variance - 1`. The pooled within-player variance is also reported for transparency; the prior strength itself uses the quasi-binomial sampling-variance approximation.
5. **Tie-breakers.** Ties are broken by solo debut count, total debut count, submission count, then username. The career view uses career total, and the rate view uses unweighted average novelty.
6. **League tier.** Each player's tier is the first word of their most recent league group. It reflects where the player is now, not their most frequent group or an innovation-based promotion.

## Caveats and design choices

- **Exact deck identity.** Two decks that differ by even one card are treated as different decks. This matches the brief's 'that deck' wording, but it means small card substitutions count as innovation.
- **Same-month co-discovery.** If several players submit the same new deck in the same month, the joint debut's 1.5 total credit is split equally rather than given in full to each player. Solo debuts remain worth 1.0, so a solo debut is still the best single-submission score. Only 6.8% of decks had more than one debut-month submitter.
- **Recency choice.** The 12-month half-life is a deliberate current-form choice. The career view is unweighted and favors early pioneers because the card pool was smaller.
- **Empirical Bayes prior.** The smoothed rate assumes a common prior across players and uses moment matching rather than a full likelihood. It is a stabilized rate estimate, not a significance test. The prior is estimated from players with at least two submissions.
- **Quasi-binomial smoothing.** Novelty is continuous in [0, 1], not a count. The prior uses a moment-matched Beta-Binomial approximation: each weighted submission contributes one effective trial and `novelty` fractional successes. This is a stabilization device, not an exact generative model.
- **Rate versus volume.** The smoothed rate is intentionally a rate: a prolific player does not lead just because they submitted more. The conservative score is retained for readers who prefer a volume-sensitive lower bound.
- **All leagues included.** Novice, Aspirant, Contender, and Exemplar submissions are pooled. The `current_group` column in the player CSV gives each player's most recent league group.
- **No legality filter.** Decks are scored as submitted. Cards that were banned later are not removed retroactively.

## Files

- `output/player_innovation_ranking.csv` — one row per player, with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission, with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck, with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and debut share by month.
- `output/top_innovators.png` and `output/top_career_innovators.png` — charts.

At the deck level, 4,439 decks debuted across 5,141 debut-month submissions (49.4% of all submissions). Of those, 4,137 were solo debuts. Total debut credit is 4,590: 1.0 for each solo debut and 1.5 for each joint-debut deck in total. The median submission had 1 prior use.
