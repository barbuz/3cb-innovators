# The Unofficial 3CB Whimsy Ranking

**Live site: <https://barbuz.github.io/3cb-whimsy/>**

This project turns the [3 Card Blind Tableau Public workbook](https://public.tableau.com/workbooks/3CardBlind.twb) into a player whimsy ranking.

A **submission** is one player's three-card deck in one league-month. A deck is whimsical when few earlier-month submissions used the exact same three-card list. Players rise by submitting novel decks; months they miss after their first submission are scored as zero.

## Explore the whimsy

The interactive explorer lives in [`docs/`](docs/) and is published at <https://barbuz.github.io/3cb-whimsy/>. GitHub Pages serves the `main` branch's `/docs` folder and redeploys on every push, so updating the site means committing to `docs/`.

It uses the barbuz night palette and Exo 2/JetBrains Mono type system, with 3 Card Blind's triangle mark, a cool blue base, and a sparing hot-pink whimsy accent. It includes:

- A **Whimsy of the Month** hero showcase: the most whimsical deck played in the latest league month, with Scryfall card art and the pilot's credit
- A compact **Most Whimsical Player** treatment (champion strip, stat tile, inline line, or leader button)
- Sortable 12-month, career-total, and monthly-rate whimsy rankings
- Search, league-tier, and one-submission-player filters
- Player cards with whimsy profiles and full submission histories
- Shareable player card links (`?player=<id>`)

### Whimsy of the Month

The hero showcase uses the same ordering as a player's best-whimsy spotlight: highest novelty first, then win rate, then pod. The difference is the pool: it looks at every submission in the latest league month instead of one player's submissions. The generated `docs/data/showcase.json` carries the winner, so the page does not need to load the full submission table to render the hero.

### Most Whimsical Player treatments

The MWP no longer takes a full hero card. Six treatments are available for review with the `mwp` query parameter:

```text
?mwp=strip      # champion strip under the Whimsy of the Month
?mwp=above      # champion strip above the Whimsy of the Month
?mwp=tile       # MWP tile in the dataset stat strip
?mwp=inline     # single line in the hero copy
?mwp=cta        # leader button replacing the primary hero CTA (default)
?mwp=cta-split  # split leader button: leader card + ranking link
```

The `cta` variants replace the "Meet the whimsical" button and render from the current rank-1 player. The default is the single leader button.

### Linking to a player

Each player card has a stable URL based on the player ID. The ranking table also links player names directly. For example:

```text
https://barbuz.github.io/3cb-whimsy/?player=741
```

Opening that URL loads the ranking data and opens the player card. The **Copy player link** button in the card copies the current URL.

### Player badges

Each player card has a **Download badge** button. It renders a 1200×630 PNG in the browser with the player's rank, whimsy score, and core stats, plus a link back to their card. The image is generated locally with the Canvas API and can be posted directly in Discord.

## Current data

The generated report and JSON carry the current snapshot, methodology, and full tables:

- [`output/ranking_report.md`](output/ranking_report.md) — current data snapshot, top 25 12-month, career total, monthly-rate leaders, threshold sensitivity, caveats.
- [`docs/data/meta.json`](docs/data/meta.json) — the compact summary used by the site.

The site reads the generated JSON at runtime, so the HTML does not need to be regenerated when the workbook changes.

The workbook is downloaded automatically. The packaged `.twb` contains a Tableau Hyper extract, which the script reads with `tableauhyperapi`.

## Automated refresh

`.github/workflows/refresh-data.yml` runs daily and checks the public Tableau workbook metadata. When the workbook's `lastUpdateDate` changes, it rebuilds the ranking, regenerates the web JSON, refreshes any new Scryfall card images, and commits the generated files. The commit to `docs/` then triggers a GitHub Pages deploy. Run the workflow manually with `force` enabled to rebuild without waiting for a Tableau update.

## How it works

1. **Normalize deck identity.** Split the `Decklist` field on `|`, trim whitespace, lowercase, and sort the three cards. The source lists are already canonical, but this prevents ordering or capitalization from creating false novelty.
2. **Count prior uses.** For each submission, count submissions of the same normalized deck in strictly earlier calendar months by any player. Same-month submissions do not count as prior uses.
3. **Assign deck novelty.** A solo novel deck is worth 1.0. A joint novel deck is worth 1.5 in total, split equally among the *k* players who submitted that deck in its first month. A later submission is worth `1 / (prior_uses + current_month_submissions)`. Decks with at least a 50% win rate keep their full novelty; below 50%, multiply by `win_rate / 0.5`, so a 40% deck keeps 80%. This adjusted novelty is the individual score used by every view.
4. **Build the monthly timeline.** The workbook has one submission per player per league-month. From a player's first submission month through the latest data month, every league month is one observation. A month with no submission from the player scores `0`; months before the first submission are excluded.
5. **Score with a 12-month half-life.** Each month gets `w = 0.5 ** (months_ago / 12)`. The main score is the weighted total over monthly observations:

   ```text
   innovation_score = sum(w * monthly_score)
   ```

   `monthly_score` is the month's win-rate-adjusted novelty or 0. This is a descriptive total, not a confidence-adjusted estimate.
6. **Keep a career score.** The unweighted `sum(monthly_score)` is shown as a secondary career ranking over the same window.
7. **Keep the rate view.** Mean whimsy is the unweighted average of monthly novelty over the same window, including missed months as zero. It is used by the rate view, not the main ranking.
8. **Rank.** Ties are broken by solo novel deck count, total novel deck count, weighted monthly average, submission count, then username. Career ties use the unweighted monthly average; rate ties use monthly average first. Players with one submission appear in the CSV but are not ranked by default.

### Why split novel-deck credit?

If ten players submit the same brand-new deck in the same month, giving each a full first-ever point would reward copying. Before the win-rate adjustment, a solo novel deck stays at 1.0; a joint novel deck is worth 1.5 in total, split equally. That gives co-discoverers a modest boost without letting a large group create unbounded credit. Joint debuts are uncommon, so this is a small correction, but it makes the ranking more defensible.

## Files

- `analysis/build_innovation_ranking.py` — end-to-end pipeline: download, unpack, score, rank, report, charts.
- `analysis/build_web_data.py` — builds the compact JSON files used by the static explorer.
- `analysis/fetch_scryfall_images.py` — resolves card names to Scryfall image URLs for the Whimsy of the Month and player-card best-whimsy showcases. It reuses the committed cache and fetches only new names; pass `--refresh` to re-fetch every card.
- `analysis/check_tableau_update.py` — compares the workbook's `lastUpdateDate` with `analysis/tableau_state.json` and reports whether a rebuild is needed. The refresh workflow calls it; it is not part of a manual rebuild.
- `analysis/tableau_state.json` — the workbook update timestamp recorded by the last refresh.
- `docs/` — the GitHub Pages site: Whimsy of the Month hero, compact MWP, rankings, player cards (best whimsy, pod, win rate, and missed months included), methodology, shareable player links, and downloadable PNG player badges.
- `docs/data/` — generated JSON the site loads at runtime: `meta.json`, `players.json`, `submissions.json`, `decks.json`, `monthly.json`, `showcase.json`, and `card-images.json`.
- `output/ranking_report.md` — methodology, top 25 12-month, career total, monthly-rate leaders, threshold sensitivity, caveats.
- `output/player_innovation_ranking.csv` — one row per player with ranks and all supporting metrics.
- `output/submissions_scored.csv` — one row per submission with prior-use counts, base and win-rate-adjusted novelty, pod, and win rate.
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
- **Missed months.** The monthly window uses the months in which the league had submissions. A league month with no submission from the player is a zero, so gaps and inactivity are penalized. Months before the first submission are excluded; the workbook does not show league membership before that first submission.
- **Recency choice.** The 12-month half-life is a deliberate current-form choice. The career score is unweighted and rewards early pioneers because the card pool was smaller.
- **Total, not a rate.** The score is a recency-weighted total, not a monthly average and not a confidence-adjusted estimate. It rewards sustained novel output; the rate view is available separately.
- **All leagues pooled.** Novice, Aspirant, Contender, and Exemplar submissions are included. The `current_group` column gives each player's most recent league group.
- **No retroactive legality filter.** Decks are scored as submitted; cards banned later are not removed.
- **Exact names only.** Alternate card names, functional equivalents, and reprints with different names are not merged.
