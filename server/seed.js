// Starting data for the shop. Dates are worked out from today, so the
// "today" and "last 7 days" screens always have something to show.

const DAYS_OF_SALES = 35;

// [name, category, quantity, costPrice, sellPrice, warnAt, days until expiry]
const PRODUCTS = [
  ['Voltic water 500ml', 'Drinks', 58, 1.4, 2, 12, null],
  ['Indomie chicken', 'Provisions', 40, 3.6, 4.5, 10, 120],
  ['Milo sachet', 'Drinks', 0, 2.3, 3, 10, 200],
  ['Peak milk (tin)', 'Provisions', 2, 7.8, 9.5, 5, 90],
  ['Frytol oil 1L', 'Provisions', 3, 27, 32, 5, 300],
  ['Sugar 1kg', 'Provisions', 14, 15, 18, 5, null],
  ['Key soap', 'Soap & care', 21, 4.8, 6, 6, null],
  ['Titus sardine', 'Provisions', 17, 10, 12, 5, 400],
  ['Rice 1kg', 'Rice & grains', 9, 18.5, 22, 5, null],
  ['Coca-Cola 350ml', 'Drinks', 30, 5.2, 6.5, 8, 60],
  ['Gino tomato (big)', 'Provisions', 11, 14, 17, 4, 6],
  ['Indomie onion', 'Provisions', 5, 3.6, 4.5, 10, 120],
  ['Ideal milk (big tin)', 'Provisions', 16, 11, 13.5, 4, 150],
  ['Geisha soap', 'Soap & care', 19, 7, 8.5, 5, null],
];

// How often each product sells, in the same order as PRODUCTS.
const POPULARITY = [30, 24, 18, 10, 9, 7, 8, 6, 9, 14, 1, 10, 1, 0];

// Same "random" numbers every time, so everyone tests with the same sales.
function randomFrom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function daysFrom(now, days) {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  return date;
}

export function createSeed(now = new Date()) {
  const random = randomFrom(54);

  const products = PRODUCTS.map(
    ([name, category, quantity, costPrice, sellPrice, warnAt, expiryDays], index) => ({
      id: index + 1,
      name,
      category,
      quantity,
      costPrice,
      sellPrice,
      warnAt,
      expiryDate: expiryDays === null ? null : daysFrom(now, expiryDays).toISOString().slice(0, 10),
      photo: null,
    }),
  );

  const bag = POPULARITY.flatMap((times, index) => Array(times).fill(products[index]));
  const pick = () => bag[Math.floor(random() * bag.length)];
  const line = (product, quantity, price = product.sellPrice) => ({
    productId: product.id,
    name: product.name,
    quantity,
    price,
    cost: product.costPrice,
  });

  const sales = [];
  const addSale = (date, items, payment, userId = 2) =>
    sales.push({ id: sales.length + 1, date: date.toISOString(), userId, payment, items });

  for (let daysAgo = DAYS_OF_SALES; daysAgo >= 0; daysAgo -= 1) {
    const day = daysFrom(now, -daysAgo);
    const lossDay = daysAgo % 9 === 3;
    const count = lossDay ? 3 : 10 + Math.floor(random() * 12);

    const open = new Date(day).setHours(7, 0, 0, 0);
    const close = new Date(day).setHours(20, 0, 0, 0);
    const midnight = new Date(day).setHours(0, 0, 0, 0);
    // Sales made today must not be in the future.
    const end = daysAgo === 0 ? Math.min(close, now.getTime()) : close;
    const start = Math.min(open, daysAgo === 0 ? Math.max(midnight, end - 3600000) : open);

    for (let n = 0; n < count; n += 1) {
      const first = pick();
      const second = pick();
      const items = [line(first, 1 + Math.floor(random() * 3))];
      if (second !== first && random() > 0.5) items.push(line(second, 1));
      addSale(new Date(start + ((end - start) * n) / count), items, random() > 0.8 ? 'momo' : 'cash');
    }
    // Damaged goods sold off below cost: gives the charts some loss days to draw.
    if (lossDay) addSale(new Date(end), [line(products[4], 6, 18)], 'cash', 1);
  }

  const debts = [
    { customerName: 'Maame Efua', amount: 45, daysAgo: 8 },
    { customerName: 'Yaw (mechanic)', amount: 120, daysAgo: 24 },
  ].map(({ customerName, amount, daysAgo }, index) => ({
    id: index + 1,
    customerName,
    amount,
    date: daysFrom(now, -daysAgo).toISOString(),
    paidDate: null,
    paidWith: null,
  }));

  return {
    shop: { name: "Ama's Provision Store", place: 'Madina' },
    users: [
      { id: 1, name: 'Auntie Ama', role: 'owner', pin: '1234' },
      { id: 2, name: 'Kofi Mensah', role: 'assistant', pin: '5678' },
    ],
    products,
    sales,
    debts,
  };
}
