import { getUser, clearUser } from './session.js';
import { icon } from './icons.js';

const PAGES = [
  { id: 'home', label: 'Home' },
  { id: 'sell', label: 'Sell' },
  { id: 'items', label: 'Items' },
  { id: 'report', label: 'Report', ownerOnly: true },
];

// Every page except login calls this first. It draws the top bar and menu,
// and sends people away if they are not signed in or not allowed on the page.
export function startPage(pageId) {
  const user = getUser();
  const page = PAGES.find((p) => p.id === pageId);
  if (!user || (page.ownerOnly && user.role !== 'owner')) {
    location.replace(user ? '/home/' : '/login/');
    throw new Error('Not allowed on this page, sending you to another one.');
  }

  const logo = document.createElement('a');
  logo.className = 'topbar__logo';
  logo.href = '/home/';
  logo.append(icon('shop', 28), 'EasyShop');

  const menu = document.createElement('nav');
  menu.className = 'menu';
  menu.setAttribute('aria-label', 'Main menu');
  for (const { id, label, ownerOnly } of PAGES) {
    if (ownerOnly && user.role !== 'owner') continue;
    const link = document.createElement('a');
    link.href = `/${id}/`;
    link.append(icon(id), label);
    if (id === pageId) link.setAttribute('aria-current', 'page');
    menu.append(link);
  }

  const switchUser = document.createElement('button');
  switchUser.className = 'topbar__user';
  switchUser.textContent = `${user.name} · Leave`;
  switchUser.addEventListener('click', () => {
    clearUser();
    location.assign('/login/');
  });

  const bar = document.createElement('header');
  bar.className = 'topbar';
  bar.append(logo, menu, switchUser);
  document.body.prepend(bar);
  return user;
}
