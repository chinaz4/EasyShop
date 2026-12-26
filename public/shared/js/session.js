// Remembers who is at the counter: { id, name, role }, role is 'owner' or 'assistant'.
const KEY = 'easyshop-user';

export const getUser = () => JSON.parse(localStorage.getItem(KEY));
export const saveUser = (user) => localStorage.setItem(KEY, JSON.stringify(user));
export const clearUser = () => localStorage.removeItem(KEY);
export const isOwner = () => getUser()?.role === 'owner';
