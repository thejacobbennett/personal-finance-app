# Household Finance

**[Open the live app](https://thejacobbennett.github.io/personal-finance-app/)** · [Explore the Household demo](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=household) · [Mobile demo in dark mode](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=household&scheme=dark&preview=phone)

Household Finance is a responsive personal finance application designed to help households understand where their money goes, spend within their means and make measurable progress toward savings goals. It combines a simple mobile check-in with detailed financial analytics and transaction-level exploration.

- **Track spending and income:** Import checking and credit card activity, review categories and original transaction descriptions, and avoid double-counting transfers.
- **Find room to save:** Compare healthy spending periods with recent habits, identify merchant and category drivers, and preview Steady, Motivated or Aggressive plans that protect recurring commitments.
- **Plan and save:** Set income and expense targets, start with editable regional spending estimates when history is unavailable, and track actual savings balances and milestones.
- **Explore your data:** Switch between five experiences, including Household, full analytics and a tabular Data Explorer. Drill from charts and Pareto rankings to individual transactions.
- **Use it on any device:** Choose light or dark mode, customize phone and desktop layouts and optionally sign in to sync a private household across devices via Supabase.

The app runs on GitHub Pages. The public repository and fictional Morgan household demo use synthetic data and dated public benchmarks, not private financial records. The demo ends November 30, 2026 (complete months only), with both surplus and deficit months.

## Choose your experience

One shared ledger, one set of category assignments, one set of financial calculations, five ways to work.

| Experience | Designed for | Try the fictional demo |
| --- | --- | --- |
| Household | Decision-first check-in: cash margin, spending pace, savings goals, regional starter plan, actionable spending drivers and simple trends | [Household · light](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=household) · [Household · dark](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=household&scheme=dark) · [Phone preview](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=household&scheme=dark&preview=phone) |
| Essential | Mobile-first cash margin, health indicators, savings goals, monthly target tracking, spending mix and concise opportunities | [Essential](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=essential) |
| Analytics | Income − spending = cash margin, six-month column chart, spending composition, detailed trends, projections and actionable detail | [Analytics · light](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=analytics) · [Analytics · dark](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=analytics&scheme=dark) |
| Analytics (Legacy) | Original full-featured workspace retained with the same reports and navigation | [Legacy](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=legacy) |
| Data Explorer | Expandable category/subcategory matrix, exact currency values, spending/income/margin/count, prior-year or current-plan comparison, month/quarter/year columns and view CSV export | [Data Explorer](https://thejacobbennett.github.io/personal-finance-app/?demo=1&experience=data) |

Use the **Experience** selector at the top of any page. Reporting date and period controls stay pinned while scrolling on desktop and mobile. The **Deeper Analytics** page contains the detailed trend and financial-health views; account imports are available in the navigation. Analytics is the automatic default for desktop, phone and the fictional demo. Explicitly saved device-specific preferences still take precedence. Use **Settings → Your experience** to set different desktop and phone defaults, choose light/dark/system color mode, and hide or reorder Household, Essential and Analytics dashboard sections. The Household phone dashboard places **Where it goes** and the six-/12-month chart directly below **Money in and out**; its section order can be customized independently of desktop. Presentation preferences are browser-local, independent of shared household settings. A household member changing a view does not change any shared transactions, goals or targets.

### Household check-in

Choose **Household** in the Experience selector for the everyday decision-first overview. It opens in Month to date and remembers its own period independently of the other experiences. The existing default Analytics layout and reporting choices are preserved. Set the phone or desktop default in Settings if you prefer.

- **Money in and out** prioritizes cash margin, recorded income and spending, with expandable period comparisons. Where the final recorded month is incomplete, comparisons use a matching prior-year cutoff. Values drill to the ledger; cash margin is not account growth.
- **Spending plan** tracks monthly actuals against current targets, including non-committed spending and a remaining-per-day indication for incomplete months. Non-committed spending includes variable essentials and irregular costs; this is a budget calculation rather than safe-to-spend cash.
- **Our savings goals** is backed by the actual saved goals and balance check-ins; Goals is also a dedicated page. **Financial cushion** requires confirmed reserve allocation and balance, and flags possible overlapping allocations.
- **Make room to save** previews Steady, Motivated and Aggressive scenarios based on healthy months and protected obligations. Only Apply changes the common plan. Switch between category actions, merchant increases, recurring discretionary habits and observed recurring bills; the top three qualifying items appear first, and **Show all** expands the ranked list when more are available. Categories are ranked by modeled monthly reduction, merchant increases by the positive change against the healthy benchmark, and habits or bills by observed monthly spending. These are review candidates, not guaranteed savings; open the matching original transactions.
- **Where it goes** switches between spending type and category; category coverage is adjustable. **Last six months** can expand to **Last 12 months** (saved per browser) and switches between cash margin, income/spending and income spent. Select months to focus the report. The Analytics tab still provides detailed trends, projections and reference ratios; Spending provides the hierarchy, merchant analysis and Pareto. The optional **Spending watchlist** can be enabled under Settings → Your experience → Customize dashboard → Household.
- **Plan** displays the existing history-based suggestions and editable monthly targets. If no completed history supports a plan, a populated regional starter draft is immediately available. Set U.S. census region and household size, enter actual take-home income, and edit any amounts. Prior completed years can provide the history-based plan early in a new year.

**Regional benchmark methodology:** 2025 [BLS Consumer Expenditure Survey regional release](https://www.bls.gov/regions/southeast/news-release/2026/consumerexpenditures_south_20261105.htm), using annual means and rounded expenditure shares for the four U.S. regions. The app estimates monthly expenses, scales shared expenses by the square root of household size relative to the regional mean and food by head count. This is an explicit approximation, not an observed joint household-size/city statistic or a minimum living cost. The personal insurance/pension component is omitted to avoid including payroll deductions in a take-home budget; debt and other actual commitments must be reviewed. No income is invented. Draft amounts are saved privately and are not applied to the historical plan or ledger. The source snapshot is dated, not live-synced. Personal records and goal balances are never included in the public demo.

### Mobile navigation and spending drivers

In Analytics and Essential, the header displays income − spending = cash margin. Analytics adds the selected period’s matched prior-year comparisons beneath each amount, plus actual and smoothed spending-to-income ratios and the prior-period percentage-point change. On phones the cash summary keeps the three cash amounts and spending-to-income ratio visible; prior-period changes, smoothed ratio and methodology sit under a single expandable comparison. The six-month grouped column chart is available in both experiences; click a month to focus the dashboard, with missing activity and incomplete latest months marked. Analytics places the compact spending donut and ranked category legend before the six-month chart (side by side on wide screens), then places savings goals next to opportunities to reduce spending. Set the donut’s cumulative coverage from its top-right selector (75% by default): individual slices show the largest categories needed to reach at least that share of positive net spending, with the remainder grouped as Other categories. Hover, focus, or tap a slice for exact amounts, percentage shares and transaction drill-through. Narrow screens stack the cards. On desktop, use the year and month strip to set the as-of date; Latest jumps to the latest recorded month. On narrow screens the compact month dropdown remains. The separate **Analytics** tab contains financial health checks and groups detailed cash-flow and spending-to-income ratio trends into one full-width chart. Overview retains the six-month chart, cash equation, health indicators, goals, spending mix and opportunities. The top switch selects either view, keeping independent chart controls, legends, projections, and transaction drill-through. Analytics (Legacy) retains its separate chart layout.

On a phone, open the persistent top-left navigation menu to access the seven core pages. Housing research has been moved to **Settings → Optional tools**; saved housing settings are retained. Essential uses a compact money-in, money-spent and cash-margin summary rather than a large hero card.

**What’s driving the increase** separates three views: merchant-level increases versus the configured healthy benchmark, recent category spending versus current plan targets, and recurring discretionary merchants (purchases in at least two completed months, ranked by net monthly spending). Desktop displays these side by side; mobile uses a compact three-way selector that changes the panel without moving the page. Other segmented filters preserve the selected control’s position while refreshing the analysis. The recurring analysis excludes protected and essential categories and inconsistent flexible classifications. Each listed merchant and category opens the corresponding transactions. Merchant totals and category overruns overlap and should not be added as savings.

### Mobile and dark mode

The fictional Morgan household is shown in all screenshots. Light and dark modes work across every experience. [Open the phone-sized demo](https://thejacobbennett.github.io/personal-finance-app/?demo=1&preview=phone&experience=essential&scheme=light) or [try the dark phone preview](https://thejacobbennett.github.io/personal-finance-app/?demo=1&preview=phone&experience=essential&scheme=dark).

<table>
  <tr><td align="center"><strong>Essential · phone overview</strong></td><td align="center"><strong>Top-left navigation</strong></td><td align="center"><strong>Goals · phone dark mode</strong></td></tr>
  <tr><td><img src="docs/screenshots/mobile-overview.jpg" alt="Mobile Essential overview, fictional data" width="245"></td><td><img src="docs/screenshots/mobile-navigation.jpg" alt="Mobile top-left menu, fictional household" width="245"></td><td><img src="docs/screenshots/mobile-goals-dark.jpg" alt="Mobile savings goal milestones and progress, dark mode, fictional data" width="245"></td></tr>
</table>

**Analytics · dark mode**

![Desktop Analytics dark mode dashboard, fictional household](docs/screenshots/analytics-dark.jpg)

**Analytics · mobile dark mode**

<img src="docs/screenshots/mobile-analytics-dark.jpg" alt="Mobile Analytics showing the cash flow equation, period comparisons and health cards with fictional data" width="290">

### Plan within your income

The Plan page in every experience includes expected monthly take-home income, desired monthly cash margin, spending ceiling, suggested expenses and projected cash left after expenses. The default income estimate averages regular recorded income over completed observed months in the as-of year (excluding bonus and extra-payroll categories); override it if your pay changes. The cash margin aim defaults to the Growth savings target and can be overridden independently for that year. The default income-fit option adds budget cuts only within explicitly flexible, non-essential and non-customized category capacity. It preserves protected commitments, raises an affordability or savings-goal shortfall warning if the ceiling cannot be met, and can be switched off to compare against the historical-restore scenario alone. Changing plan assumptions updates the modeled targets, forecasts and target tracking; it does not change historical transactions.

Target tracking compares full-month plan income, expenses and cash margin against recorded actuals, with partial-month context. In Data Explorer, use the income or cash margin metric and compare against current plan targets for aggregate comparisons. Cash margin is a modeled surplus, not confirmation of actual savings transfers.

Data Explorer uses the selected reporting window and budget months, with the same treatment of transfers, refunds, debt and confirmed income as Analytics. Missing month coverage is shown as a dash. Category targets are forward-looking, not historical: the optional comparison multiplies the as-of-year plan by the selected full-month count, and is available for spending windows within that year only. Subcategories have no separate plan targets. Select numeric values to drill to the matching transactions, edit them from the ledger, or export the displayed aggregate rows.

Tooltips open after a short intentional hover on chart points and category amounts. Matrix row labels and expansion controls do not trigger tooltips; plot backgrounds no longer produce hover popups. A short grace period lets the pointer travel to the drill-through action. Tapping a chart marker or amount opens detail directly.

The Overview, Spending, Plan and Growth examples below illustrate the detailed Analytics (Legacy) reports.

## Overview
![Overview showing fictional demo data](docs/screenshots/overview.jpg)

- The three icon-led health indicators cover spending-plan alignment, savings-goal progress, and the emergency buffer. Spending plan compares average actual spending across the plan’s recent observed completed months with current monthly category targets (not historical budget targets). Select each tile for its detailed view. Goal and reserve values use current manually maintained balances. An unconfirmed reserve is labeled estimated; funding progress is not a guarantee of meeting a deadline.
- Track net spending, actual and smoothed regular income, cash margin and spending-to-income ratios.
- Use As of Month with YTD, MTD or rolling 12-month periods and matched historical comparisons.
- Change the trend view to monthly, cumulative, period change, rolling average or indexed values; comparison controls appear only in each chart’s change-vs-comparison views. Each chart keeps its own comparison basis, history range and grouping. History defaults to trailing 12 months, independent of the reporting-period slicer, and can show YTD, trailing 6/12/24/36/60 months, or all available. Charts with up to 12 periods fit the mobile card; longer histories scroll horizontally within the chart, including nested housing charts, without widening the page. [Open the phone-sized fictional demo preview](https://thejacobbennett.github.io/personal-finance-app/?demo=1&preview=phone) to test common viewport widths. Group by calendar month, quarter, or year; flow totals are summed, ratios use weighted spending/income, and missing required records are not silently zero-filled. Click a displayed date group to cross-filter; partial groups are marked with an asterisk. Three-month rolling views use available preceding calendar months, even across year/reporting-window boundaries; rolling ratios divide total spending by total income in those three months. Missing months are omitted rather than treated as zero. Choose **12-month rolling average** (or **12-month rolling ratio**) in Overview, Spending, Merchant trends and Housing. Each point uses the twelve calendar months ending at that point, independent of the visible history and group-by setting. Dollar flows are monthly averages (not annual totals); ratios divide total spending by total income. Quarterly/yearly points use the window ending in the group’s last displayed month. Missing required months leave gaps; the latest recorded month may be incomplete. Rolling drill-through opens the full calculation window, and category tooltip breakdowns use the same monthly average. Select month labels or chart points to drill into detail. Hover a chart point and move into its tooltip to use View underlying transactions; the tooltip retains the selected point during the pointer transition. Actual income is initially hidden in trend legends; turn it on whenever needed. The overview cash-flow chart opens in Monthly amount each session, and the spending-to-income chart opens in Monthly ratio grouped by month each session. Chart Y-axes open on Auto every session; manually switch an individual chart to 0 minimum when needed. Independently switch between a zero baseline (negative values are still shown) and automatic scaling. A dark reference line marks exactly zero whenever it falls within the displayed range. Dismiss the incomplete-month warning for the current session; a changed warning can appear again.
- Toggle **Historical trend** and **Plan & targets** under expense amount or cumulative charts. Choose 3, 6 or 12 projected months after the as-of month and show either or both forecasts. The trend is a nonnegative linear extrapolation using up to six recent completed calendar months (at least three recorded); the plan follows the selected intensity, protected commitments and custom category targets. Compare modeled expense differences over the horizon. Future points are dotted/dashed and shaded, not recorded transactions, never used in actual KPIs or transaction drill-through. Plan projections apply to totals and categories; subcategory and merchant charts offer historical forecasts only because targets are not maintained at those levels. Quarterly/yearly grouping sums the projected months separately from observed amounts, and cumulative forecasts extend the recorded running total.
- Compare financial ratios with labeled planning references. The app distinguishes take-home debt burden from lender gross-income DTI and identifies the modeled emergency reserve.

## Spending and transactions
![Category drill-through and subcategory breakdown using fictional data](docs/screenshots/hierarchy.jpg)

- On Spending, choose **Cash margin** or **Cumulative cash margin** in Trend view for household income less net spending, with optional income and spending context lines. The cumulative view starts at the first displayed month, sums recorded activity across calendar years and drills into the entire running period. Missing months are unplotted; transfers do not count. Category trend selections return to spending amounts. Wide chart cards stack interactive series legends to the right; narrow cards and phones keep compact legends below. Long legends scroll independently.
- Expand category and subcategory hierarchies, toggle chart legends, isolate a category and drill to its transactions. Select a category in Chart breakdown and choose Category total or Subcategories; hover a category legend (or tap its menu) for the same shortcuts. Non-flat lines mark the first highest and lowest visible point with red and green outlines while keeping the series fill.
- Open **Spending → Pareto** to rank merchant, category or subcategory by net spending or purchase count for the selected reporting window. Set a 1–100% cutoff (default 80%); the bars distinguish the smallest ranked group reaching that threshold from the rest, with a cumulative-share line and expandable matrix showing rank, amount, individual share, cumulative amount and cumulative share. Hover a bar for details or click a bar or matrix row for transactions. All spending and Reviewable spending are available; nonpositive group totals are excluded from the ranked denominator and reconciled in a note. Manage merchant groups to combine related merchants without changing transaction classifications or source records. Group mappings are stored privately with the household, and the ranked matrix can be exported as CSV.
- The transaction ledger, drill-through and edit dialog retain the assigned merchant, category and subcategory alongside the original source description and memo where available. Search matches those original details as well as assigned labels; editing classifications does not rewrite source fields.
- Explore **Merchant analysis** from Spending or the Overview's **What’s driving the increase** card. Rank merchants by net spending, purchase count, increased monthly spend versus the chosen healthy benchmark, or year-over-year increase; search specific merchants, compare average purchase size, and drill to their individual transactions. Reviewable scope excludes protected commitments (but is not a classification of all spending as waste). All spending includes commitments. Refunds reduce net spend and transfers are excluded. Merchant trends use the same independent history, grouping, comparison and drill-through controls as category charts. Prior-year changes compare the selected budget months with the corresponding months last year. If the final month is in progress, compare through the same recorded transaction-date day last year (rather than suppressing the comparison or treating the prior full month as equivalent); the displayed cutoff and clickable prior-year amount make the result auditable. Missing comparison months remain unavailable. Benchmark comparisons use observed completed months.
- Import checking, credit card or previously categorized CSV files. Review potential duplicates and correct category, subcategory, flow, budget month and merchant.
- Transfers and card payments are excluded from net spending; debt obligations and credit card interest are separately classified. Review ambiguous cases before relying on totals.
- Request AI-assisted category/subcategory suggestions for review-flagged expenses. Suggestions are explicitly approved before updating records; the app reuses prior descriptions and human corrections during imports.

## Savings planning
![Savings intensity and earlier spending benchmark with fictional data](docs/screenshots/plan.jpg)

- Compare prior spending habits with current expenses; preserve protected commitments including new tuition or other recurring obligations.
- Set category targets directly in the Plan tab; switch between targets, target tracking, spending changes, protected commitments and goals.
- Select a healthy reference period (first 3, 4, 5, 6 or 9 months, or a custom date range). Recent spending uses completed observed months after the reference period, with the latest incomplete month excluded. Steady, Motivated and Aggressive recover 40%, 85% and 100% of the obligation-adjusted historical gap, respectively, subject to protected floors and custom budget overrides. Spending reductions are separate from net cash margin; they do not guarantee cash savings.
- **Track actual savings progress.** In Household or Essential, open Goals; in Analytics, choose Plan → Savings goals. Each goal displays a confirmed allocated balance, funded percentage, 25/50/75/100% milestones, next milestone amount, remaining savings, planned monthly contribution and an optional deadline.
- Select **Update savings** to enter a dated confirmed balance. Check-ins record actual net balance change (including deposits, withdrawals, interest or corrections), not expected contributions, cash margin or bank transfers inferred from the ledger. Same-day check-ins replace the day's balance; existing goals without history begin at the first confirmed check-in. Expand **Balance history** for dated values and changes. The monthly balance-growth estimate uses elapsed days from the first to latest check-in and is shown after at least 30 days. History is stored in the same private household state and included in backups.
- Forecasts are conditional on the planned contribution and assumed annual percentage yield (APY); the optional deadline indicates whether that modeled path is on pace. No funds are transferred. Do not count the same savings in multiple goals.

![Detailed savings goal progress with confirmed balance history, fictional data and dark mode](docs/screenshots/goals-dark.jpg)

- Explore growth assumptions and recurring contributions in Growth. Housing is no longer a main tab; open Settings → Optional tools → Housing research and affordability for down-payment requirements, mortgage scenarios and dated market benchmarks. The listing search defaults to DeFuniak Springs, FL; legacy workspaces still using the previous exact default migrate on load. Listings are dated snapshots plus saved comparables, not live MLS data; Jackson metro prices remain a separately labeled comparison benchmark. Projections are hypothetical, not quotes or investment recommendations.

![Savings growth scenarios with fictional data](docs/screenshots/growth.jpg)

### Import Capital One savings balance

From **Growth → Capital One savings** (also available on **Imports**), choose a Capital One 360 Performance Savings activity CSV containing Account Number, Transaction Date, Transaction Type, Transaction Amount and Balance. Review the latest running balance and confirm. The app stores dated balance snapshots, deduplicates overlapping exports by date, rejects multiple accounts and preserves any newer manually confirmed balance. Only dates, balances and an optional masked account suffix are retained; the activity is not added to the expense or income ledger, and goal allocations are not changed. Recorded balance history is separate from scenario projections. The latest transaction date is the balance's observation date—not necessarily the file export date.

## Shared household and private data
Select **Sign in / Import** in the navigation, then choose **Create an account** or **Sign in**. Create an account with your email and password, confirm the password, verify the email using the link in your inbox, then return to the live app and sign in. If the confirmation link opens an unavailable localhost page, the verification may already have succeeded: return to the live app and sign in instead of registering again. The designated owner can invite members using their verified email; share the live app URL with the invitee. Invited members can edit the same household, and the owner can remove access. You can switch between accessible households. Invitations expire after 30 days and are not sent automatically by email.

Cloud saves use a versioned workspace record and optimistic revision checks so an older browser cannot silently overwrite another device's changes. A conflict requires reviewing or backing up unsaved edits and reloading the server copy. Cloud records are held in memory. With Keep me signed in enabled (the default), only Supabase session tokens and a household ID are remembered in app-specific browser storage; passwords and cloud ledgers are not persisted. On return, the app validates/refreshes the session and restores the last accessible household. Sign out on shared devices. Closing a private browsing session, clearing site data, revoking access or an expired refresh token can require signing in again. Signed-out local mode remains available (not encrypted or synchronized); export backups securely.

The application is hosted publicly but private records are not part of the repository or Pages artifact. Supabase Auth and row-level security restrict access to the owner and invited members. The frontend uses only a publishable API key. Private seed records are held in a non-exposed schema and claimed only by the verified designated owner. Never commit actual transactions, financial backups, banking identifiers, private settings, service-role keys, or AI API keys.

## Household settings
Each household can change its private display name, choose from 13 named color presets (Forest, Ocean, Slate, Terracotta, Sage, Midnight, Graphite, Coastal, Sandstone, Burgundy, Lavender, Blush and Golden Hour) or custom accent, sidebar and light canvas colors, and choose comfortable or compact display density. Settings sync with the household in cloud mode, remain local in signed-out mode, and are session-only in the fictional demo.

## AI categorization configuration
The authenticated `categorize-transactions` Edge Function sends limited, sanitized merchant labels and existing taxonomy labels to OpenAI only after the user explicitly requests suggestions. It receives no amounts, dates, bank account numbers, original descriptions, or notes. The function validates auth, workspace access and a daily request quota. It uses structured outputs and checks the returned category/subcategory against the allowed taxonomy. Review and approve suggestions individually.

To activate AI, set `OPENAI_API_KEY` in the project's **Edge Function Secrets** dashboard (never in the frontend or Git). The default model is `gpt-6-luna` and can be overridden with `OPENAI_CATEGORIZATION_MODEL`. A separate API account with billing may be required. Without the key the app reports that AI is not configured; normal imports, editing and analytics continue working.

## Development and deployment
The app uses dependency-free vanilla JavaScript, CSS and HTML with a cents-based financial model. The source files are `model.js`, `app.js`, `cloud-client.js`, `demo.js`, `market-data.js`, `styles.css`, and `index.template.html`. Build the standalone page:

```bash
python build.py
node tests.cjs
node startup.test.cjs
node trends.test.cjs
node commitments.test.cjs
node reporting.test.cjs
node reporting-ui.test.cjs
node cloud.test.cjs
node settings.test.cjs
node goal-progress.test.cjs
node merchant.test.cjs
node pareto.test.cjs
node projection.test.cjs
node experience.test.cjs
```

GitHub Actions builds, tests and deploys the generated `index.html` only. Supabase migration files and the Edge Function source are in `supabase/`; configure Auth email verification and the live app redirect URL in the dashboard. In Authentication → URL Configuration, set the Site URL and add the exact production redirect URL: `https://thejacobbennett.github.io/personal-finance-app/`. Use a dedicated Supabase project, and replace the publishable project configuration for a separate deployment. The demo query parameter never reads or writes local ledger storage or accesses the database.

## Limitations and roadmap
- The current sync stores a versioned JSON ledger and plan per household in Postgres. A normalized transaction model, background synchronization, fine-grained member roles and encrypted exports are future improvements.
- No automatic bank connection is enabled. A consent-based provider such as Plaid would require supported institutions, approval, server-side token handling and a separate secure sync integration.
- Housing and market snapshots are dated, not a live MLS feed. Home criteria, rates, reserve assumptions, and savings inputs are illustrative and adjustable. Review outliers, incomplete months and potential import duplicates.
- Auth confirmation email delivery depends on Supabase email configuration. For broader signups, use a production SMTP provider and configure the site's redirect URL. Password recovery and installable PWA support are future improvements.

