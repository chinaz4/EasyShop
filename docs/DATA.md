# Data and shared functions

Every page depends on these names. You may add to them, but do not rename or remove anything without telling the group.

## Rules

- Money is a number in cedis: `4.5`, not `"GH₵ 4.50"`. Use `money()` only when showing it.
- Dates with a time are ISO text from `new Date().toISOString()`.
- Each sale keeps its **own copy** of the price and cost. If the owner changes a price later, old reports stay correct.

## What the server stores

```js
// GET /api/products
{ id: 4, name: 'Peak milk (tin)', category: 'Provisions', quantity: 2,
  costPrice: 7.8, sellPrice: 9.5, warnAt: 5, expiryDate: '2027-03-26' /* or null */, photo: null }

// GET /api/sales
{ id: 1, date: '2026-12-28T09:15:00.000Z', userId: 2, payment: 'cash', // 'cash', 'momo' or 'credit'
  items: [{ productId: 4, name: 'Peak milk (tin)', quantity: 1, price: 9.5, cost: 7.8 }] }

// GET /api/debts
{ id: 1, customerName: 'Maame Efua', amount: 45, date: '…', paidDate: null, paidWith: null }

// GET /api/users   (PINs are never sent)
{ id: 1, name: 'Auntie Ama', role: 'owner' } // or 'assistant'

// GET /api/shop
{ name: "Ama's Provision Store", place: 'Madina' }
```

Categories: `Drinks`, `Provisions`, `Soap & care`, `Rice & grains`.

Useful addresses: `/api/products/4`, `/api/products?category=Drinks`, `/api/sales?date_gte=2026-12-28`.

## Saving a sale

The Sell page sends this:

```js
await api.post('/sales', {
  date: new Date().toISOString(), userId: user.id, payment: 'credit',
  customerName: 'Maame Efua', // only for credit
  items: [{ productId: 4, name: 'Peak milk (tin)', quantity: 1, price: 9.5, cost: 7.8 }],
});
```

This already saves the sale. Until task B1 is done, it does **not** reduce stock or create a debt. The Sell page does not need to change when B1 arrives.

After B1, if there is not enough stock, the server saves nothing and `api.post` throws an error with a message you can show, such as "Only 2 Peak milk (tin) left".

## Shared functions

| Import from `/shared/js/` | Use |
|---|---|
| `layout.js` | `const user = startPage('sell')`: draws the menu and checks who is signed in. Call it first |
| `api.js` | `api.get(path)`, `api.post(path, data)`, `api.patch(path, data)`, `api.remove(path)` |
| `session.js` | `getUser()`, `isOwner()` |
| `calc.js` | `saleTotal(items)`, `summarise(sales)`, `stockFlags(product)`, `round(amount)` |
| `format.js` | `money(1245.5)` gives "GH₵ 1,245.50". Also `dayKey(date)`, `longDate(date)` |
| `item-picture.js` | `itemPicture(product)`: photo, or a coloured square with initials |
| `icons.js` | `icon('sell')` |

`summarise(sales)` returns `{ count, sold, cost, made, cash, momo, credit }`.

`stockFlags(product)` returns `{ finished, low, expiring, daysLeft }`.

Coming from Ahmed: `groupByDay` and `rankItems` in `calc.js` (task C1), and `drawBars` in `chart.js` (task C2).

## The PIN is not real security

Hiding profit from the assistant happens in the browser, which is fine for this project. A real shop would need checks on the server too. Say this if you are asked in the presentation.
