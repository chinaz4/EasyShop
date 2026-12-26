# Tasks

**10 working days: Monday 28 December to Wednesday 6 January.**
7 to 9 January is spare time for problems. Submission is Sunday 10 January, so aim to submit on the 9th.

The app already runs with a menu, sign-in, sample data and an empty page for each feature. Nobody has to wait for someone else to start.

## Milestones

| Days | Dates | At the end of this stage |
|---|---|---|
| 1 to 2 | 28 to 29 Dec | Every page shows real data from the API |
| 3 to 5 | 30 Dec to 1 Jan | A sale can be recorded, and it changes stock and money figures |
| 6 to 7 | 2 to 3 Jan | Works on phone, tablet and desktop, for both owner and assistant |
| 8 | 4 Jan | **No new features from today.** Everyone tests the whole app |
| 9 | 5 Jan | Bugs fixed |
| 10 | 6 Jan | Final version tagged `v1.0`, presentation practised |

## A task is done when

It does what "Done when" says, works at 375, 768 and 1280 px, shows no red console errors, passes `npm test`, and is merged into `main`.

## Joy: project manager

| Task | Days | Done when |
|---|---|---|
| P1 Set up GitHub | Before day 1 | Everyone can clone and run the app. `main` is protected: it needs a pull request, one review and a passing `check` |
| P2 Settle the decisions below | Day 1 | Each decision is written in this file |
| P3 Daily check-in and merging | 1 to 10 | No pull request waits more than a day |
| P4 Report and slides | 8 to 10 | Everyone has read them, and the demo has been practised twice |
| P5 Submit | By 9 Jan | A fresh clone of `v1.0` runs on another computer |

## Roland: Sell page (`public/sell/`)

| Task | Days | Done when |
|---|---|---|
| S1 Item tiles | 1 to 2 | Items come from the API. Search and category buttons work. Finished items cannot be tapped |
| S2 This sale | 3 | Tapping adds an item, − and + change it, the total is right, and you cannot sell more than is left |
| S3 Payment and saving | 4 to 5 | Cash shows the change to give. Credit asks for the customer's name. Save clears the sale and shows a clear "Saved" message. Double-tapping saves once |
| S4 Phone layout | 6 to 7 | Matches the phone wireframe: list of items with the total and Save fixed at the bottom |

## Nana Owusu: Items page (`public/items/`)

| Task | Days | Done when |
|---|---|---|
| I1 Item list | 1 to 2 | Shows every item with its status. The All, Running low, Expiring soon and Finished filters show correct counts. Search works |
| I2 Add and edit | 3 to 4 | One form does both. It shows "You will make ₵… on each one", warns if the item sells below cost, and rejects empty or negative values |
| I3 Add stock | 5 | `/items/?add=4` opens "How many did you buy?" for item 4, and saving raises the quantity |
| I4 Phone layout and assistant view | 6 to 7 | The table becomes cards on a phone. The assistant sees no cost or gain |

## Jeffrey: Home page (`public/home/`)

| Task | Days | Done when |
|---|---|---|
| H1 Greeting and three money cards | 1 to 2 | Figures come from `summarise()`. The greeting matches the time of day. "Record a sale" is the biggest button |
| H2 Running out soon | 3 | Lists the lowest items. "Add stock" goes to `/items/?add=<id>` |
| H3 7-day chart, best and worst sellers | 4 to 5 | Uses `drawBars` (C2) and `rankItems` (C1) |
| H4 Assistant view and phone layout | 6 to 7 | The assistant sees only Record a sale, today's sales and Running out soon |

## Wilfred: shared design and sign-in (`public/shared/css/`, `public/login/`)

| Task | Days | Done when |
|---|---|---|
| U1 Shared components | 1 to 2 | Category buttons, pop-up box and "Saved" message are ready, and announced to the group |
| L1 Sign-in | 3 to 4 | Matches the mockup: tap your picture, then a number pad with four dots. The keyboard also works |
| U2 Menu and user button | 5 | Matches the mockup. The current page is obvious and leaving is easy |
| U3 Consistency check | 6 to 7 | All five pages use the same spacing, buttons and text sizes. The Nunito font is stored in the project, so it works offline |

## Ahmed: calculations and Money report (`calc.js`, `chart.js`, `public/report/`)

| Task | Days | Done when |
|---|---|---|
| C1 `groupByDay` and `rankItems` | 1 to 2 | Both have tests. Days without sales count as 0, and items never sold are included |
| C2 `drawBars` chart | 3 | Shared chart: green bars above the line, red striped bars below it, with amounts and labels |
| R1 Report cards and sentence | 4 | Today, This week and This month change every figure and the sentence |
| R2 Daily chart and best sellers | 5 | Both follow the chosen period |
| R3 Print and phone layout | 6 to 7 | Prints cleanly on one or two pages |

## Cyril: mock API and debts (`server/`, `public/report/debts.js`)

| Task | Days | Done when |
|---|---|---|
| B1 Saving a sale | 1 to 3 | In `server/routes/sales.js`: checks stock, uses the product's real price and cost, reduces stock, and creates a debt for credit. If anything is wrong, nothing is saved. Has tests |
| B2 Adding stock | 4 | `POST /api/products/:id/add-stock` with `{ quantity }` raises stock and rejects 0 or less. Has tests |
| B3 Who owes me | 5 to 6 | Shows debts, how long each has been owed, and the total. "Paid" asks cash or MoMo first, then updates it. Ahmed adds the one line that loads it on the report page |
| B4 Help fix bugs | 7 to 9 | |

## Prince: automatic tests (`tests/`)

| Task | Days | Done when |
|---|---|---|
| Q1 Check the sums by hand | 1 to 3 | Ten sales worked out on paper match `summarise()`, and are added as tests |
| Q2 Full-sale test | 4 to 6 | Tests that a sale lowers stock, a refused sale changes nothing, and a credit sale creates a debt |
| Q3 Test every merge | 3 to 9 | Pulls `main` daily and reports problems as GitHub Issues with steps and a screenshot |

## Vincent: testing with people and devices (`docs/qa/`)

| Task | Days | Done when |
|---|---|---|
| V1 Finish the checklist | 1 to 2 | [docs/qa/checklist.md](qa/checklist.md) covers every page and both users |
| V2 Test on real devices | 3 to 7 | Checked on an Android phone, a tablet and a laptop. Problems are GitHub Issues |
| V3 Try it with real people | 6 to 7 | Two people outside the group, ideally shop owners, record a sale without help. Notes saved in `docs/qa/` |
| V4 Final check | 8 to 10 | Every line of the checklist passes on `main` |

## Decisions for day 1

The mockups leave these open. If nobody objects on day 1, we use the suggestion.

| # | Question | Suggestion | Affects |
|---|---|---|---|
| 1 | With only "sales minus cost", a loss happens only when an item is sold below cost. Do we also record spending, such as rent, light bill and spoiled goods? | Not in version 1. Say "money made on goods sold". If we have time, add a "Money I spent" page | Ahmed, Jeffrey |
| 2 | The mockup shows cost and gain on the Items page. Can the assistant see them? | No. The assistant can only add stock. The owner adds and edits items | Nana Owusu |
| 3 | Credit needs a customer name, but the mockup has no box for it | Show the box only when Credit is chosen | Roland |
| 4 | "Add stock" has no screen in the mockups | A small pop-up: "How many did you buy?" | Nana Owusu, Jeffrey |
| 5 | The money buttons stop at ₵50 | Add ₵100, ₵200, "Exact" and a box for any amount | Roland |
| 6 | The end-of-day summary is a core feature but has no page | The Home cards, plus the "Today" button on the report from the wireframe | Ahmed |
| 7 | Does "Cash you should have" include debts paid today, and money already in the box each morning? | Include debts paid in cash today. Leave out the morning money | Ahmed, Jeffrey |

## If we fall behind

Drop these first, in this order: item photos, printing, expiry warnings, "Who owes me". Do not drop recording a sale, stock, the money figures or the phone layout.
