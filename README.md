# The Unofficial 3CB Whimsy Ranking

This project turns the [3 Card Blind Tableau Public workbook](https://public.tableau.com/workbooks/3CardBlind.twb) into a player whimsy ranking.

A **submission** is one player's three-card deck in one league-month. A deck is whimsical when few earlier-month submissions used the exact same three-card list. Players rise by submitting novel decks; months they miss after their first submission are scored as zero.

## Explore the whimsy

The interactive explorer is in [`docs/`](docs/) and is ready to publish with GitHub Pages. It uses the barbuz night palette and Bricolage/JetBrains Mono type system, with 3 Card Blind's triangle mark, a cool blue base, and a sparing hot-pink whimsy accent. It includes:

- 12-month, career-total, and monthly-rate whimsy rankings
- Search and league-tier filters
- Player cards with whimsy profiles and full submission histories
- Shareable player card links (`?player=<id>`)

To publish it, make the repository public, then open **Settings → Pages**, set **Source** to **Deploy from a branch**, choose **Branch: `main`** and **Folder: `/docs`**, and save. The site will be available at:

```text
https://barbuz.github.io/3cb-innovators/
```

### Linking to a player

Each player card has a stable URL based on the player ID. The ranking table also links player names directly. For example:

```text
https://barbuz.github.io/3cb-innovators/?player=741
```

Opening that URL loads the ranking data and opens the player card. The **Copy player link** button in the card copies the current URL.

## Data snapshot

- **10,407 submissions** from **2,464 players**
- **4,439 distinct decks**
- **51 months with submissions**, August 2022 – November 2026
- **1,411 qualified players** with at least 2 submissions

The workbook is downloaded automatically. The packaged `.twb` contains a Tableau Hyper extract, which the script reads with `tableauhyperapi`.

## Headline ranking (12-month half-life, missed months = 0, minimum 2 submissions)

| Rank | Player | 12-month score | Career score | Subs | Months | Missed | Novel decks | Solo novel decks | Monthly avg |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Storm Crow Go | 8.909 | 12.000 | 12 | 12 | 0 | 12 | 12 | 1.000 |
| 2 | SuperYahoo | 7.903 | 17.781 | 30 | 30 | 0 | 17 | 16 | 0.700 |
| 3 | Meriadoctor | 7.049 | 14.172 | 28 | 30 | 2 | 17 | 14 | 0.598 |
| 4 | Izzle42 | 6.902 | 11.133 | 20 | 20 | 0 | 13 | 10 | 0.689 |
| 5 | possibility-storm | 6.400 | 8.372 | 10 | 10 | 0 | 10 | 8 | 0.925 |
| 6 | ChesseTheWasp | 6.359 | 17.842 | 31 | 39 | 8 | 17 | 17 | 0.567 |
| 7 | Dryad of the Cycle | 6.294 | 12.650 | 21 | 23 | 2 | 14 | 12 | 0.679 |
| 8 | Lucassis | 5.757 | 13.820 | 23 | 27 | 4 | 16 | 13 | 0.639 |
| 9 | Sea-Kay | 5.662 | 17.501 | 42 | 42 | 0 | 20 | 11 | 0.508 |
| 10 | Mercury Mercury | 5.615 | 6.961 | 9 | 9 | 0 | 8 | 7 | 0.898 |

**Career total (unweighted):** ChesseTheWasp, SuperYahoo, Sea-Kay, Qvaak, yumyum36. See `output/ranking_report.md` for the full tables.

## How it works

1. **Normalize deck identity.** Split the `Decklist` field on `|`, trim whitespace, lowercase, and sort the three cards. The source lists are already canonical, but this prevents ordering or capitalization from creating false novelty.
2. **Count prior uses.** For each submission, count submissions of the same normalized deck in strictly earlier calendar months by any player. Same-month submissions do not count as prior uses.
3. **Assign deck novelty.** A solo novel deck is worth 1.0. A joint novel deck is worth 1.5 in total, split equally among the *k* players who submitted that deck in its first month. A later submission is worth `1 / (prior_uses + current_month_submissions)`.
4. **Build the monthly timeline.** The workbook has one submission per player per league-month. From a player's first submission month through the latest data month, every league month is one observation. A month with submissions but none from the player scores `0`; months before the first submission are excluded.
5. **Score with a 12-month half-life.** Each month gets `w = 0.5 ** (months_ago / 12)`. The main score is a conservative weighted total over monthly observations:

   ```text
   innovation_score = sum(w * monthly_score) - 1.645 * SD(monthly_score) * sqrt(sum(w^2))
   ```

   `monthly_score` is the month's novelty or 0. The standard error uses every month, including zero months. The effective sample size is `(sum(w)^2) / sum(w^2)`.
6. **Keep a career score.** The unweighted `sum(monthly_score) - 1.645 * SD(monthly_score) * sqrt(months)` is shown as a secondary career ranking over the same window.
7. **Rank.** Ties are broken by solo novel deck count, total novel deck count, weighted monthly average, submission count, then username. The career score uses unweighted monthly average; the mean score uses monthly average first. Players with one submission appear in the CSV but are not ranked by default.

### Why split novel-deck credit?

If ten players submit the same brand-new deck in the same month, giving each a full first-ever point would reward copying. A solo novel deck stays at 1.0; a joint novel deck is worth 1.5 in total, split equally. That gives co-discoverers a modest boost without letting a large group create unbounded credit. Only 6.8% of decks had more than one submitter in their first month, so this is a small correction, but it makes the ranking more defensible.

## Files

- `analysis/build_innovation_ranking.py` — end-to-end pipeline: download, unpack, score, rank, report, charts.
- `analysis/build_web_data.py` — builds the compact JSON files used by the static explorer.
- `analysis/fetch_scryfall_images.py` — resolves card names to Scryfall image URLs for the best-whimsy deck showcase.
- `docs/` — the GitHub Pages site: rankings, player cards (best whimsy, pod, win rate, and missed months included), methodology, and shareable player links.
- `output/ranking_report.md` — methodology, top 25 12-month, career total, monthly-rate leaders, threshold sensitivity, caveats.
- `output/player_innovation_ranking.csv` — one row per player with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission with prior-use counts, novelty weights, pod, and win rate.
- `output/decks.csv` — one row per distinct deck with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and novel share by month.
- `output/top_innovators.png` — 12-month top 15 chart.
- `output/top_career_innovators.png` — career-total top 15 chart.
- `data/submissions_raw.csv` — the extracted submission table before scoring (generated, not committed).

## Reproduce

```bash
pip install -r requirements.txt
python analysis/build_innovation_ranking.py
python analysis/build_web_data.py
python analysis/fetch_scryfall_images.py
```

The first script downloads `3CardBlind.twb`, unpacks its Hyper extracts into `wb/`, and writes everything to `output/`. The second turns those outputs into the compact JSON files under `docs/data/`. The third resolves the card names to Scryfall image URLs for the player-card deck showcase.

## Caveats

- **Exact deck identity.** A one-card change makes a new deck. This matches the brief's "that deck" wording, but small substitutions count as whimsy.
- **Missed months.** The monthly window uses the months in which the league had submissions. A month with submissions but none from the player is a zero, so gaps and inactivity are penalized. Months before the first submission are excluded; the workbook does not show league membership before that first submission.
- **Recency choice.** The 12-month half-life is a deliberate current-form choice. The career score is unweighted and rewards early pioneers because the card pool was smaller.
- **Weighted uncertainty.** The weighted standard error assumes independent monthly observations with common variance. That is a conservative approximation, not an exact confidence interval.
- **All leagues pooled.** Novice, Aspirant, Contender, and Exemplar submissions are included. The `current_group` column gives each player's most recent league group.
- **No retroactive legality filter.** Decks are scored as submitted; cards banned later are not removed.
- **Exact names only.** Alternate card names, functional equivalents, and reprints with different names are not merged.
