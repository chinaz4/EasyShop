export function loginRoute(db) {
  return (req, res) => {
    const { userId, pin } = req.body;
    const user = db.get('users').find({ id: userId }).value();
    if (!user || user.pin !== pin) {
      return res.status(401).json({ message: 'That PIN is not correct. Try again.' });
    }
    const { pin: _hidden, ...safeUser } = user;
    res.json(safeUser);
  };
}
