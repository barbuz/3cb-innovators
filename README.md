# 3 Card Blind — Player Innovation Ranking

This project turns the [3 Card Blind Tableau Public workbook](https://public.tableau.com/workbooks/3CardBlind.twb) into a player innovation ranking.

A **submission** is one player's three-card deck in one league-month. A deck is innovative when few earlier-month submissions used the exact same three-card list. Players rise in the ranking by submitting more novel decks, not by copying established ones.

## Explore the rankings

The interactive explorer is in [`docs/`](docs/) and is ready to publish with GitHub Pages. It uses the barbuz night palette and Bricolage/JetBrains Mono type system, with 3 Card Blind's triangle mark and a cool blue accent. It includes:

- 12-month innovation, career-total, innovation-rate, and influence rankings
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
- **1,411 qualified players** with at least 2 submissions

The workbook is downloaded automatically. The packaged `.twb` contains a Tableau Hyper extract, which the script reads with `tableauhyperapi`.

## Headline ranking (12-month half-life, minimum 2 submissions)

| Rank | Player | 12-month score | Career score | Subs | Debut decks | Solo debuts | Avg prior | Avg novelty |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | Storm Crow Go | 8.909 | 12.000 | 12 | 12 | 12 | 0.000 | 1.000 |
| 2 | SuperYahoo | 7.903 | 17.781 | 30 | 17 | 16 | 2.067 | 0.700 |
| 3 | Meriadoctor | 7.191 | 14.464 | 28 | 17 | 14 | 5.214 | 0.640 |
| 4 | ChesseTheWasp | 6.950 | 19.056 | 31 | 17 | 17 | 1.065 | 0.714 |
| 5 | Izzle42 | 6.902 | 11.133 | 20 | 13 | 10 | 0.700 | 0.689 |
| 6 | ThePrimalPrime | 6.690 | 13.000 | 13 | 13 | 13 | 0.000 | 1.000 |
| 7 | Dryad of the Cycle | 6.605 | 13.174 | 21 | 14 | 12 | 0.524 | 0.744 |
| 8 | possibility-storm | 6.400 | 8.372 | 10 | 10 | 8 | 0.000 | 0.925 |
| 9 | Lucassis | 6.353 | 14.716 | 23 | 16 | 13 | 0.739 | 0.750 |
| 10 | Sea-Kay | 5.662 | 17.502 | 42 | 20 | 11 | 2.452 | 0.508 |

**Career total (unweighted):** ChesseTheWasp, SuperYahoo, AurebeshX, Sea-Kay, yumyum36. See `output/ranking_report.md` for the full tables.

## How it works

1. **Normalize deck identity.** Split the `Decklist` field on `|`, trim whitespace, lowercase, and sort the three cards. The source lists are already canonical, but this prevents ordering or capitalization from creating false novelty.
2. **Count prior uses.** For each submission, count submissions of the same normalized deck in strictly earlier calendar months by any player. Same-month submissions do not count as prior uses.
3. **Assign deck novelty.** A solo debut is worth 1.0. A joint debut is worth 1.5 in total, split equally among the *k* players who submitted that deck in its debut month. A later submission is worth `1 / (prior_uses + current_month_submissions)`.
4. **Score players with a 12-month half-life.** Each submission gets `w = 0.5 ** (months_ago / 12)`. The main score is a conservative weighted total:

   ```text
   innovation_score = sum(w * novelty) - 1.645 * SD(novelty) * sqrt(sum(w^2))
   ```

   The standard error uses the weights, not raw submission count. The effective sample size is `(sum(w)^2) / sum(w^2)`.
5. **Keep a career view.** The unweighted `sum(novelty) - 1.645 * SD(novelty) * sqrt(submissions)` is shown as a secondary career-total ranking.
6. **Rank.** Ties are broken by solo debut count, total debut count, weighted average novelty, submission count, then username. The career view uses unweighted average novelty; the rate view uses average novelty first. Players with one submission appear in the CSV but are not ranked by default.

### Why split debut credit?

If ten players submit the same brand-new deck in the same month, giving each a full first-ever point would reward copying. A solo debut stays at 1.0; a joint debut is worth 1.5 in total, split equally. That gives co-discoverers a modest boost without letting a large group create unbounded credit. Only 6.8% of decks had more than one debut-month submitter, so this is a small correction, but it makes the ranking more defensible.

## Files

- `analysis/build_innovation_ranking.py` — end-to-end pipeline: download, unpack, score, rank, report, charts.
- `analysis/build_web_data.py` — builds the compact JSON files used by the static explorer.
- `docs/` — the GitHub Pages site: rankings, player cards, timeline, deck index, and methodology.
- `output/ranking_report.md` — methodology, top 25 12-month, career total, innovation-rate leaders, influential pioneers, threshold sensitivity, caveats.
- `output/player_innovation_ranking.csv` — one row per player with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and debut share by month.
- `output/top_innovators.png` — 12-month top 15 chart.
- `output/top_career_innovators.png` — career-total top 15 chart.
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
- **Recency choice.** The 12-month half-life is a deliberate current-form choice. The career view is unweighted and rewards early pioneers because the card pool was smaller.
- **Weighted uncertainty.** The weighted standard error assumes independent submissions with common variance. That is a conservative approximation, not an exact confidence interval.
- **All leagues pooled.** Novice, Aspirant, Contender, and Exemplar submissions are included. The `current_group` column gives each player's most recent league group.
- **No retroactive legality filter.** Decks are scored as submitted; cards banned later are not removed.
- **Exact names only.** Alternate card names, functional equivalents, and reprints with different names are not merged.
