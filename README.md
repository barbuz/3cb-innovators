# 3 Card Blind — Player Innovation Ranking

This project turns the [3 Card Blind Tableau Public workbook](https://public.tableau.com/workbooks/3CardBlind.twb) into a player innovation ranking.

A **submission** is one player's three-card deck in one league-month. A deck is innovative when few earlier-month submissions used the exact same three-card list. The ranking estimates each player's repeatable novelty rate, not their raw submission volume.

## Explore the rankings

The interactive explorer is in [`docs/`](docs/) and is ready to publish with GitHub Pages. It uses the barbuz night palette and Bricolage/JetBrains Mono type system, with 3 Card Blind's triangle mark and a cool blue accent. It includes:

- Smoothed 12-month rate, career-total, raw-rate, and influence rankings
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

## Headline ranking (smoothed 12-month rate, minimum 2 submissions)

| Rank | Player | Smoothed rate | Raw weighted rate | Conservative | Subs | Debut decks | Solo debuts | Avg prior |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | Storm Crow Go | 0.742 | 1.000 | 8.909 | 12 | 12 | 12 | 0.000 |
| 2 | ThePrimalPrime | 0.707 | 1.000 | 6.690 | 13 | 13 | 13 | 0.000 |
| 3 | possibility-storm | 0.684 | 0.908 | 6.400 | 10 | 10 | 8 | 0.000 |
| 4 | Jank Collector | 0.675 | 0.925 | 5.518 | 15 | 13 | 13 | 0.200 |
| 5 | Mercury Mercury | 0.675 | 0.903 | 5.615 | 9 | 8 | 7 | 0.222 |
| 6 | calendardays | 0.671 | 1.000 | 4.939 | 8 | 8 | 8 | 0.000 |
| 7 | ManzanAutentica | 0.665 | 1.000 | 4.649 | 6 | 6 | 6 | 0.000 |
| 8 | nitemice | 0.662 | 0.936 | 4.818 | 12 | 11 | 11 | 0.083 |
| 9 | mr_powerup | 0.661 | 0.930 | 4.604 | 10 | 9 | 9 | 0.200 |
| 10 | Ani | 0.656 | 0.922 | 4.607 | 10 | 9 | 8 | 0.100 |

**Career total (unweighted):** ChesseTheWasp, SuperYahoo, AurebeshX, Sea-Kay, yumyum36. See `output/ranking_report.md` for the full tables.

## How it works

1. **Normalize deck identity.** Split the `Decklist` field on `|`, trim whitespace, lowercase, and sort the three cards. The source lists are already canonical, but this prevents ordering or capitalization from creating false novelty.
2. **Count prior uses.** For each submission, count submissions of the same normalized deck in strictly earlier calendar months by any player. Same-month submissions do not count as prior uses.
3. **Assign deck novelty.** A solo debut is worth 1.0. A joint debut is worth 1.5 in total, split equally among the *k* players who submitted that deck in its debut month. A later submission is worth `1 / (prior_uses + current_month_submissions)`.
4. **Score players with a 12-month half-life.** Each submission gets `w = 0.5 ** (months_ago / 12)`. A player's raw weighted rate is `sum(w * novelty) / sum(w)`. The primary score is an empirical Bayes smoothed rate:

   ```text
   smoothed_rate = (sum(w * novelty) + prior_mean * prior_strength)
                   / (sum(w) + prior_strength)
   ```

   The prior mean is the global weighted mean. The prior strength is estimated by moment matching on qualified players from the between-player variance after subtracting expected sampling noise. Small samples shrink toward the global mean; scores stay between 0 and 1.
5. **Keep the conservative view.** The previous lower bound, `sum(w * novelty) - 1.645 * SD(novelty) * sqrt(sum(w^2))`, is retained as a volume-sensitive secondary score. It can be negative for low-volume players.
6. **Keep a career view.** The unweighted `sum(novelty) - 1.645 * SD(novelty) * sqrt(submissions)` is shown as a secondary career-total ranking.
7. **Rank.** Ties are broken by solo debut count, total debut count, submission count, then username. The career view uses career total; the raw-rate view uses unweighted average novelty. Players with one submission appear in the CSV but are not ranked by default.

### Why split debut credit?

If ten players submit the same brand-new deck in the same month, giving each a full first-ever point would reward copying. A solo debut stays at 1.0; a joint debut is worth 1.5 in total, split equally. That gives co-discoverers a modest boost without letting a large group create unbounded credit. Only 6.8% of decks had more than one debut-month submitter, so this is a small correction, but it makes the ranking more defensible.

## Files

- `analysis/build_innovation_ranking.py` — end-to-end pipeline: download, unpack, score, rank, report, charts.
- `analysis/build_web_data.py` — builds the compact JSON files used by the static explorer.
- `docs/` — the GitHub Pages site: rankings, player cards, timeline, deck index, and methodology.
- `output/ranking_report.md` — methodology, top 25 smoothed rate, conservative comparison, career total, raw-rate leaders, influential pioneers, threshold sensitivity, caveats.
- `output/player_innovation_ranking.csv` — one row per player with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission with prior-use counts and novelty weights.
- `output/decks.csv` — one row per distinct deck with first appearance, reuse counts, and first submitter(s).
- `output/monthly_summary.csv` — submissions, unique decks, and debut share by month.
- `output/top_innovators.png` — smoothed 12-month top 15 chart.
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
- **Empirical Bayes prior.** The smoothed rate assumes a common prior across players and uses moment matching rather than a full likelihood. It is a stabilized rate estimate, not a significance test. The prior is estimated from players with at least two submissions.
- **Quasi-binomial smoothing.** Novelty is continuous in [0, 1], not a count. The prior uses a moment-matched Beta-Binomial approximation: each weighted submission contributes one effective trial and `novelty` fractional successes. This is a stabilization device, not an exact generative model.
- **Rate versus volume.** The smoothed rate is intentionally a rate: a prolific player does not lead just because they submitted more. The conservative score is retained for readers who prefer a volume-sensitive lower bound.
- **All leagues pooled.** Novice, Aspirant, Contender, and Exemplar submissions are included. The `current_group` column gives each player's most recent league group.
- **No retroactive legality filter.** Decks are scored as submitted; cards banned later are not removed.
- **Exact names only.** Alternate card names, functional equivalents, and reprints with different names are not merged.
