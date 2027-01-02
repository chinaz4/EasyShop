import { saleTotal } from '../../public/shared/js/calc.js';

const PAYMENTS = ['cash', 'momo', 'credit'];

// POST /api/sales: saves the sale, lowers the stock and writes down the debt for credit.
// Everything is checked first and changed after, so a refused sale changes nothing.
export function salesRoute(db) {
  return (req, res) => {
    const refuse = (status, message) => res.status(status).json({ message });
    const { userId, payment, items } = req.body;

    const date = new Date(req.body.date ?? Date.now());
    if (Number.isNaN(date.getTime())) return refuse(400, 'The date of this sale is not correct.');
    if (!db.get('users').find({ id: userId }).value()) {
      return refuse(400, 'Sign in again before you save this sale.');
    }
    if (!PAYMENTS.includes(payment)) return refuse(400, 'Choose cash, MoMo or credit.');

    const customerName = typeof req.body.customerName === 'string' ? req.body.customerName.trim() : '';
    if (payment === 'credit' && !customerName) {
      return refuse(400, 'Type the name of the customer taking it on credit.');
    }

    if (!Array.isArray(items) || items.length === 0) return refuse(400, 'Add at least one item to the sale.');

    // Add up lines for the same product, so two lines of 3 cannot pass when only 5 are left.
    const quantities = new Map();
    for (const item of items) {
      const product = db.get('products').find({ id: item?.productId }).value();
      if (!product) return refuse(400, 'One of these items is no longer in the shop.');
      if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
        return refuse(400, `The number of ${product.name} must be 1 or more.`);
      }
      quantities.set(product, (quantities.get(product) ?? 0) + item.quantity);
    }
    for (const [product, quantity] of quantities) {
      if (quantity > product.quantity) {
        return refuse(409, product.quantity > 0
          ? `Only ${product.quantity} ${product.name} left`
          : `${product.name} is finished`);
      }
    }

    // The price and cost come from our own products, never from the browser.
    const sale = {
      date: date.toISOString(),
      userId,
      payment,
      items: [...quantities].map(([product, quantity]) => ({
        productId: product.id,
        name: product.name,
        quantity,
        price: product.sellPrice,
        cost: product.costPrice,
      })),
    };
    if (payment === 'credit') sale.customerName = customerName;

    const saved = db.get('sales').insert(sale).value();
    for (const [product, quantity] of quantities) product.quantity -= quantity;
    if (payment === 'credit') {
      db.get('debts').insert({
        customerName,
        amount: saleTotal(sale.items),
        date: sale.date,
        paidDate: null,
        paidWith: null,
      }).value();
    }
    db.write();
    res.status(201).json(saved);
  };
}
