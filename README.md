# 3 Card Blind — Player Innovation Ranking

This project turns the [3 Card Blind Tableau Public workbook](https://public.tableau.com/workbooks/3CardBlind.twb) into a player innovation ranking.

A **submission** is one player's three-card deck in one league-month. A deck is innovative when few earlier-month submissions used the exact same three-card list. Players rise in the ranking by submitting more novel decks, not by copying established ones.

## Explore the rankings

The interactive explorer is in [`docs/`](docs/) and is ready to publish with GitHub Pages. It uses the barbuz night palette and Bricolage/JetBrains Mono type system, with 3 Card Blind's triangle mark and a cool blue accent. It includes:

- All-time, recent-form, innovation-rate, and influence rankings
- Search and league-tier filters
- Player cards with novelty profiles and full submission histories
- A monthly timeline of submissions and debut share
- A searchable deck index with copyable decklists

To publish it, make the repository public, then open **Settings → Pages**, set **Source** to **Deploy from a branch**, choose **Branch: `main`** and **Folder: `/docs`**, and save. The site will be available at:

```text
https://barbuz.github.io/3cb-innovators/
```

## Data snapshot

- **10,407 submissions** from **2,464 players**
- **4,439 distinct decks**
- **51 monthly periods**, August 2022 – November 2026
- **280 qualified players** with at least 10 submissions

The workbook is downloaded automatically. The packaged `.twb` contains a Tableau Hyper extract, which the script reads with `tableauhyperapi`.

## Headline ranking (all time, minimum 10 submissions)

| Rank | Player | Innovation score | Submissions | Debut decks | Solo debuts | Avg prior uses | Avg novelty |
|---:|---|---:|---:|---:|---:|---:|---:|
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

**Recent form (24-month half-life):** SuperYahoo, ChesseTheWasp, Storm Crow Go, Sea-Kay, Dryad of the Cycle. See `output/ranking_report.md` for the full tables.

## How it works

1. **Normalize deck identity.** Split the `Decklist` field on `|`, trim whitespace, lowercase, and sort the three cards. The source lists are already canonical, but this prevents ordering or capitalization from creating false novelty.
2. **Count prior uses.** For each submission, count submissions of the same normalized deck in strictly earlier calendar months by any player. Same-month submissions do not count as prior uses.
3. **Assign deck novelty.** A deck's debut month is worth one unit of novelty credit, split equally among the *k* players who submitted that deck in its debut month. A later submission is worth `1 / (1 + prior_uses)`.
4. **Score players.** The innovation score is a conservative estimate of a player's total novelty:

   ```text
   innovation_score = sum(novelty) - 1.645 * SD(novelty) * sqrt(submissions)
   ```

   This is a 95% one-sided lower confidence bound. It rewards both the number of innovative decks and a consistent record, and it keeps a player with only a handful of submissions from topping the table.
5. **Rank.** Ties are broken by solo debut count, total debut count, average novelty, submission count, then username. Players with fewer than 10 submissions appear in the CSV but are not ranked.

### Why split debut credit?

If ten players submit the same brand-new deck in the same month, giving each a full first-ever point would reward copying. Splitting the debut month's one unit of credit keeps the total first-credit for each deck at exactly 1.0. Only 6.8% of decks had more than one debut-month submitter, so this is a small correction, but it makes the ranking more defensible.

## Files

- `analysis/build_innovation_ranking.py` — end-to-end pipeline: download, unpack, score, rank, report, charts.
- `analysis/build_web_data.py` — builds the compact JSON files used by the static explorer.
- `docs/` — the GitHub Pages site: rankings, player cards, timeline, deck index, and methodology.
- `output/ranking_report.md` — methodology, top 25 all-time, recent form, innovation-rate leaders, influential pioneers, caveats.
- `output/player_innovation_ranking.csv` — one row per player with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and debut share by month.
- `output/top_innovators.png` — all-time top 15 chart.
- `output/top_recent_innovators.png` — recent-form top 15 chart.
- `data/submissions_raw.csv` — the extracted submission table before scoring (generated, not committed).

## Reproduce

```bash
pip install -r requirements.txt
python analysis/build_innovation_ranking.py
python analysis/build_web_data.py
```

The first script downloads `3CardBlind.twb`, unpacks its Hyper extracts into `wb/`, and writes everything to `output/`. The second turns those outputs into the compact JSON files under `docs/data/`.

## Caveats

- **Exact deck identity.** A one-card change makes a new deck. This matches the brief's "that deck" wording, but small substitutions count as innovation.
- **Early-era advantage.** The card pool was smaller and less explored in 2022–2023, so the all-time ranking rewards early pioneers. The recent-form table is the better view of current innovation.
- **All leagues pooled.** Novice, Aspirant, Contender, and Exemplar submissions are included. The `primary_group` column lets you slice by league.
- **No retroactive legality filter.** Decks are scored as submitted; cards banned later are not removed.
- **Exact names only.** Alternate card names, functional equivalents, and reprints with different names are not merged.
