# How we work together

## The four rules

1. **Only change files in folders you own.** If you need a change somewhere else, ask that owner.
2. **Never push to `main`.** Work on your own branch and open a pull request.
3. **One task, one branch, one small pull request.** Merge at least every two days.
4. **Run `npm test` before you open a pull request.** GitHub runs it again, and we do not merge if it fails.

## Who owns what

| Files | Owner |
|---|---|
| `public/login/`, `public/shared/css/`, `shared/js/layout.js`, `icons.js`, `item-picture.js` | Wilfred |
| `public/home/` | Jeffrey |
| `public/sell/` | Roland |
| `public/items/` | Nana Owusu |
| `public/report/`, `shared/js/calc.js`, `format.js`, `chart.js` | Ahmed |
| `server/`, `shared/js/api.js`, `session.js`, `public/report/debts.js`, `package.json` | Cyril |
| `tests/` | Prince (anyone may add a new test file) |
| `docs/qa/` | Vincent |
| `README.md`, the rest of `docs/`, `.github/` | Joy |

Changes to `public/shared/` affect every page. Put them in their own pull request, and tell the group when it is merged.

## Every day

```
git switch main
git pull
git switch -c sell/s1-item-tiles      # new task: page/task-number-name
```

Work, then save it:

```
git add public/sell
git commit -m "S1: show item tiles"
npm test
git push -u origin sell/s1-item-tiles
```

Open the pull request on GitHub. One other person reviews it, then Joy merges it.

If your branch lasts more than a day, bring in the latest work each morning with `git pull origin main`.

**If you get a merge conflict:** stop and message the owner of that file. Do not guess, and never use `git push --force`.

## Tailwind and plain CSS

You can use either one. They share the same colours and sizes.

| | Tailwind class | Plain CSS |
|---|---|---|
| Main green | `bg-shop` `text-shop` | `var(--color-shop)` |
| Gold (record or save a sale only) | `bg-gold` | `var(--color-gold)` |
| Text, helper text | `text-ink` `text-muted` | `var(--color-ink)` `var(--color-muted)` |
| Gain, loss | `text-gain` `bg-gain-soft` `text-loss` `bg-loss-soft` | `var(--color-gain)` and so on |
| Text sizes | `text-big` `text-title` `text-section` `text-body` `text-label` | `var(--text-big)` and so on |
| Corners | `rounded-card` `rounded-button` | `var(--radius-card)` |
| Tap height | `min-h-touch` | `var(--spacing-touch)` |

All the names are in `public/shared/css/theme.css`.

- **Tailwind's own colours are switched off.** `bg-blue-500` does nothing, so every page stays in our style.
- **Do not style the same element both ways.** Your page's CSS file always beats Tailwind classes, which gets confusing.
- **Write Tailwind class names in full.** `'bg-' + colour` does not work, because Tailwind cannot find it.
- **In plain CSS, start class names with your page name**, such as `.sell-basket`.
- Ready-made classes for both: `card`, `button`, `button--gold`, `button--outline`, `field`, `tag`, `message`, `big-number`.
- Design for phones first, then add `md:` (768 px) and `lg:` (1024 px).

## Things that break the app

- **Do not commit `server/db.json` or `app.css`.** Git already ignores them. Do not force them in.
- **Do not run `npm install some-package`.** Ask Cyril, because two people changing `package-lock.json` causes conflicts.
- **Do not rename a field or shared function** listed in [DATA.md](DATA.md). Other pages depend on it. Adding a new one is fine.
- **Put names and other typed text on the page with `textContent`, not `innerHTML`.** Otherwise an item called `<b>Milk` breaks the page.
- **Start links with `/`**, for example `/shared/js/api.js`.
- **Open the app at http://localhost:3000.** Double-clicking the HTML file does not work.
