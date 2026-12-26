# EasyShop

A simple stock and profit tracker for small shops in Ghana. Group 54.

Built with HTML, Tailwind CSS (plain CSS also works) and JavaScript, with JSON Server as a mock API.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer. Clone the project somewhere **outside OneDrive**, because OneDrive can lock or damage Git and `node_modules` files.

```
npm install
npm start
```

Open http://localhost:3000. Stop it with Ctrl + C.

| Sign in as | PIN | Sees |
|---|---|---|
| Auntie Ama (owner) | 1234 | Everything |
| Kofi Mensah (assistant) | 5678 | No profit figures, no Money report |

| Command | What it does |
|---|---|
| `npm start` | Runs the app and rebuilds Tailwind each time you save |
| `npm test` | Checks that nothing is broken. Run it before every pull request |
| `npm run reset` | Puts the shop data back to the start, with sales up to today |

## Where things are

```
public/              What the browser loads
  login/             One folder per page. Each has index.html, a .css and a .js file
  home/
  sell/
  items/
  report/
  shared/            Used by every page, so change it carefully
    css/             theme.css (colours, sizes), components.css (buttons, cards), layout.css (menu)
    js/              api, session, calc, format, layout, icons, item-picture
server/              Mock API: server.js, seed.js (starting data), routes/
tests/               Automatic checks
docs/                Team documents
```

## Team documents

- [TASKS.md](docs/TASKS.md): who does what, and by when
- [CONTRIBUTING.md](docs/CONTRIBUTING.md): how to work without conflicts. Read this before you start
- [DATA.md](docs/DATA.md): the data and shared functions every page relies on
