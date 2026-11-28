# houseledger-budget-site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/fadmard9-del/houseledger-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/fadmard9-del/houseledger-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

HouseLedger is a working household budget site for one family — the Hartonos of Depok, two earners and two children — with complete, real-shaped figures in Indonesian rupiah for October (closed), November (current) and December (planned) 2026. It has five linked sections: a dashboard with the month at a glance, a budget planner for 16 categories with an add-expense form that really updates the totals, a bills page with due dates and working paid checkboxes, four savings goals with progress and one-click contributions, and an insights page with a six-month income-vs-spending chart and a 50/30/20 check. The site is plain static files under `app/` — no build step, no network requests — and every total is computed from the same data rows, so the pages never disagree. `main.ts` hands the entry in: it copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — or open app/index.html in any browser
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=loraha-march&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
