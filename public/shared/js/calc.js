// All the shop's sums live here, so every page shows the same numbers.
// No HTML and no server calls in this file: numbers in, numbers out.

export const round = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;

export function saleTotal(items) {
  return round(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
}

// Turns a list of sales into the figures on the Home and Money report cards.
export function summarise(sales) {
  const totals = { count: sales.length, sold: 0, cost: 0, made: 0, cash: 0, momo: 0, credit: 0 };
  for (const sale of sales) {
    const total = saleTotal(sale.items);
    totals.sold += total;
    totals.cost += sale.items.reduce((sum, item) => sum + item.cost * item.quantity, 0);
    totals[sale.payment] += total;
  }
  totals.made = totals.sold - totals.cost;
  for (const key of Object.keys(totals)) totals[key] = round(totals[key]);
  return totals;
}

const EXPIRY_WARNING_DAYS = 7;

// An item can be both running low and expiring, so each answer is separate.
export function stockFlags(product, now = new Date()) {
  const daysLeft = product.expiryDate
    ? Math.ceil((new Date(`${product.expiryDate}T23:59:59`) - now) / 86400000) - 1
    : null;
  return {
    finished: product.quantity === 0,
    low: product.quantity > 0 && product.quantity <= product.warnAt,
    expiring: daysLeft !== null && daysLeft <= EXPIRY_WARNING_DAYS,
    daysLeft,
  };
}
