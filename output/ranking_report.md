# 3 Card Blind — Player Innovation Ranking

Data snapshot: **10,407 submissions** from **2,464 players** across **51 monthly periods** (August 2022 – November 2026). **4,439 distinct decks** were submitted. The busiest month was August 2025 with 367 submissions.

## How the ranking works

Each row in the source data is a player-month submission of a three-card deck. For every submission I count how many earlier-month submissions used the exact same three-card list. A deck that had never appeared before is maximally innovative; a deck that had already been submitted many times is not.

- **Deck novelty.** A deck's debut month is worth one unit of novelty credit, split equally among everyone who submitted that deck in its debut month. A later submission is worth `1 / (1 + prior_uses)`, where `prior_uses` counts submissions of the same deck in strictly earlier months by any player.
- **Innovation score** = a conservative estimate of a player's total novelty: `sum(novelty) - 1.645 * SD(novelty) * sqrt(submissions)`. This is a 95% one-sided lower confidence bound. It rewards both the number of innovative decks and a consistent record, and it keeps small samples from topping the table.
- Players need at least **10 submissions** to be ranked. That leaves **280 qualified players** out of 2,464.

## All-time innovation ranking (top 25)

| Rank | Player | Innovation score | Submissions | Debut decks | Solo debuts | Avg prior uses | Avg novelty |
|---|---|---|---|---|---|---|---|
| 1 | ChesseTheWasp | 19.056 | 31 | 17 | 17 | 1.065 | 0.714 |
| 2 | SuperYahoo | 17.594 | 30 | 17 | 16 | 2.067 | 0.694 |
| 3 | Sea-Kay | 17.295 | 42 | 20 | 11 | 2.452 | 0.497 |
| 4 | AurebeshX | 16.959 | 22 | 19 | 16 | 0.136 | 0.856 |
| 5 | yumyum36 | 16.114 | 32 | 20 | 15 | 1.875 | 0.616 |
| 6 | Qvaak | 15.737 | 35 | 20 | 15 | 3.429 | 0.561 |
| 7 | cerel | 14.856 | 36 | 15 | 15 | 8.833 | 0.530 |
| 8 | Meriadoctor | 14.182 | 28 | 17 | 14 | 5.214 | 0.630 |
| 9 | Telph | 14.159 | 31 | 14 | 13 | 4.097 | 0.573 |
| 10 | Lucassis | 14.002 | 23 | 16 | 13 | 0.739 | 0.724 |
| 11 | Draper | 13.838 | 23 | 14 | 14 | 1.913 | 0.728 |
| 12 | Dryad of the Cycle | 13.255 | 21 | 14 | 12 | 0.524 | 0.745 |
| 13 | NimonaTheOozeDragon | 13.237 | 15 | 14 | 14 | 0.133 | 0.956 |
| 14 | ThePrimalPrime | 13.000 | 13 | 13 | 13 | 0.000 | 1.000 |
| 15 | spideroi | 12.609 | 34 | 12 | 11 | 5.676 | 0.481 |
| 16 | Tarvis | 12.575 | 19 | 15 | 13 | 0.526 | 0.787 |
| 17 | Jank Collector | 12.510 | 15 | 13 | 13 | 0.200 | 0.922 |
| 18 | jbutterdie | 12.401 | 19 | 15 | 13 | 0.368 | 0.782 |
| 19 | Xenon | 12.074 | 25 | 15 | 13 | 2.920 | 0.621 |
| 20 | Sand_Crab | 12.009 | 39 | 11 | 8 | 5.410 | 0.397 |
| 21 | Storm Crow Go | 12.000 | 12 | 12 | 12 | 0.000 | 1.000 |
| 22 | Koytru | 11.881 | 16 | 13 | 12 | 0.438 | 0.854 |
| 23 | Arctuiss | 11.521 | 17 | 12 | 11 | 0.412 | 0.794 |
| 24 | Ikorn | 11.362 | 40 | 12 | 5 | 4.600 | 0.359 |
| 25 | KruzhoK | 11.256 | 30 | 9 | 8 | 4.533 | 0.481 |

## Recent form (24-month half-life, top 15)

The all-time score gives early pioneers full credit for exploring a young card pool. The recent score applies the same logic but halves a submission's weight every 24 months, so it reflects who is innovating now.

| Rank | Player | Recent score | Submissions | Debut decks | Solo debuts | Avg prior uses | Avg novelty |
|---|---|---|---|---|---|---|---|
| 1 | SuperYahoo | 11.229 | 30 | 17 | 16 | 2.067 | 0.694 |
| 2 | ChesseTheWasp | 10.596 | 31 | 17 | 17 | 1.065 | 0.714 |
| 3 | Storm Crow Go | 9.780 | 12 | 12 | 12 | 0.000 | 1.000 |
| 4 | Sea-Kay | 9.482 | 42 | 20 | 11 | 2.452 | 0.497 |
| 5 | Dryad of the Cycle | 9.440 | 21 | 14 | 12 | 0.524 | 0.745 |
| 6 | Meriadoctor | 9.402 | 28 | 17 | 14 | 5.214 | 0.630 |
| 7 | Lucassis | 9.095 | 23 | 16 | 13 | 0.739 | 0.724 |
| 8 | Qvaak | 8.931 | 35 | 20 | 15 | 3.429 | 0.561 |
| 9 | yumyum36 | 8.712 | 32 | 20 | 15 | 1.875 | 0.616 |
| 10 | Izzle42 | 8.523 | 20 | 13 | 10 | 0.700 | 0.684 |
| 11 | Jank Collector | 7.806 | 15 | 13 | 13 | 0.200 | 0.922 |
| 12 | spideroi | 7.746 | 34 | 12 | 11 | 5.676 | 0.481 |
| 13 | cerel | 7.674 | 36 | 15 | 15 | 8.833 | 0.530 |
| 14 | Telph | 7.384 | 31 | 14 | 13 | 4.097 | 0.573 |
| 15 | Xenon | 7.355 | 25 | 15 | 13 | 2.920 | 0.621 |

## Highest innovation rate (top 10, minimum 10 submissions)

The main score rewards volume as well as novelty. This view instead ranks by average novelty per submission, which favors players who almost always bring something new.

| Rank | Player | Avg novelty | Submissions | Debut decks | Solo debuts | Avg prior uses |
|---|---|---|---|---|---|---|
| 1 | ThePrimalPrime | 1.000 | 13 | 13 | 13 | 0.000 |
| 2 | Storm Crow Go | 1.000 | 12 | 12 | 12 | 0.000 |
| 3 | Mr Meow Meow | 1.000 | 11 | 11 | 11 | 0.000 |
| 4 | The Tavernkeep | 1.000 | 10 | 10 | 10 | 0.000 |
| 5 | nitemice | 0.958 | 12 | 11 | 11 | 0.083 |
| 6 | NimonaTheOozeDragon | 0.956 | 15 | 14 | 14 | 0.133 |
| 7 | Obsydian_k | 0.944 | 12 | 11 | 11 | 0.167 |
| 8 | mr_powerup | 0.933 | 10 | 9 | 9 | 0.200 |
| 9 | Jank Collector | 0.922 | 15 | 13 | 13 | 0.200 |
| 10 | Googy-Ham | 0.917 | 11 | 11 | 10 | 0.000 |

## Most influential pioneers (top 10)

Innovation is not only about being first; it is also about changing the metagame. This table counts later submissions of decks a player was first to submit. It uses the same qualified-player pool.

| Player | Decks pioneered | Later uses of those decks | Submissions | Innovation score |
|---|---|---|---|---|
| aanginer | 9 | 113 | 13 | 6.347 |
| may | 8 | 104 | 30 | 8.835 |
| rubber ducko | 7 | 102 | 16 | 5.324 |
| OmneAurumNon | 6 | 94 | 14 | 4.240 |
| Sea-Kay | 20 | 93 | 42 | 17.295 |
| Aethus | 9 | 88 | 35 | 7.737 |
| TheNumberPie | 6 | 87 | 21 | 4.424 |
| Googy-Ham | 11 | 86 | 11 | 8.575 |
| Yabio | 13 | 84 | 33 | 9.734 |
| Trickpa | 13 | 84 | 22 | 8.985 |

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
4. **Player aggregation.** The innovation score is the 95% one-sided lower confidence bound on the sum of per-deck novelty. It is calculated as `sum - 1.645 * standard_deviation * sqrt(n)`. The lower bound is a deliberate conservative choice: a player with a short record needs a stronger signal to reach the top.
5. **Tie-breakers.** Ties are broken by solo debut count, total debut count, average novelty, submission count, then username.

## Caveats and design choices

- **Exact deck identity.** Two decks that differ by even one card are treated as different decks. This matches the brief's 'that deck' wording, but it means small card substitutions count as innovation.
- **Same-month co-discovery.** If several players submit the same new deck in the same month, the debut credit is split equally rather than given in full to each player. Only 6.8% of decks had more than one debut-month submitter, so this affects a small share of the data.
- **Early-era advantage.** The card pool was smaller and less explored in 2022–2023. The all-time ranking therefore rewards early pioneers; the recent ranking is the better view of current innovation.
- **All leagues included.** Novice, Aspirant, Contender, and Exemplar submissions are pooled. The `primary_group` column in the player CSV lets you slice by league.
- **No legality filter.** Decks are scored as submitted. Cards that were banned later are not removed retroactively.

## Files

- `output/player_innovation_ranking.csv` — one row per player, with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission, with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck, with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and debut share by month.
- `output/top_innovators.png` and `output/top_recent_innovators.png` — charts.

At the deck level, 4,439 decks debuted across 5,141 debut-month submissions (49.4% of all submissions). Of those, 4,137 were solo debuts. Total debut credit is 4,439, equal to the number of distinct decks. The median submission had 1 prior use.
