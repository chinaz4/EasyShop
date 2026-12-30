// All the shop's sums live here, so every page shows the same numbers.
// No HTML and no server calls in this file: numbers in, numbers out.
import { dayKey } from './format.js';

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

// Groups sales into one summary per day, oldest first, ending on endDate.
// Days with no sales are included with all figures set to 0.
export function groupByDay(sales, days = 7, endDate = new Date()) {
  if (days <= 0) return [];
  const end = new Date(endDate);
  const keys = [];
  const byDay = new Map();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const key = dayKey(new Date(end.getFullYear(), end.getMonth(), end.getDate() - offset));
    keys.push(key);
    byDay.set(key, []);
  }
  for (const sale of sales) {
    const key = dayKey(sale.date);
    if (byDay.has(key)) byDay.get(key).push(sale);
  }
  return keys.map((day) => ({ day, ...summarise(byDay.get(day)) }));
}

// Ranks products from best seller to worst seller.
// Products that have never been sold are included with 0s.
export function rankItems(sales, products = []) {
  const byProduct = new Map();
  for (const product of products) {
    byProduct.set(product.id, {
      productId: product.id,
      name: product.name,
      quantity: 0,
      sold: 0,
      cost: 0,
      made: 0,
    });
  }
  for (const sale of sales) {
    for (const item of sale.items) {
      let entry = byProduct.get(item.productId);
      if (!entry) {
        entry = {
          productId: item.productId,
          name: item.name,
          quantity: 0,
          sold: 0,
          cost: 0,
          made: 0,
        };
        byProduct.set(item.productId, entry);
      }
      entry.quantity += item.quantity;
      entry.sold += item.price * item.quantity;
      entry.cost += item.cost * item.quantity;
    }
  }
  return [...byProduct.values()]
    .map((entry) => {
      const sold = round(entry.sold);
      const cost = round(entry.cost);
      return { ...entry, sold, cost, made: round(sold - cost) };
    })
    .sort((a, b) => (
      b.quantity - a.quantity
      || b.made - a.made
      || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    ));
}
