// POST /api/products/:id/add-stock with { quantity }: adds what the shop just bought.
export function addStockRoute(db) {
  return (req, res) => {
    const product = db.get('products').getById(req.params.id).value();
    if (!product) return res.status(404).json({ message: 'This item is no longer in the shop.' });

    const { quantity } = req.body;
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Type how many you bought. It must be 1 or more.' });
    }

    product.quantity += quantity;
    db.write();
    res.json(product);
  };
}
