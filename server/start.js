// npm start: runs the server and rebuilds the Tailwind CSS each time a file is saved.
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const tailwind = [
  'node_modules/@tailwindcss/cli/dist/index.mjs',
  '-i', 'public/shared/css/main.css',
  '-o', 'public/shared/css/app.css',
];
const options = { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] };

// Build once first, so the first page you open already has its styles.
const build = spawnSync(process.execPath, tailwind, options);
if (build.status !== 0) process.exit(1);

const children = [
  spawn(process.execPath, [...tailwind, '--watch=always'], options),
  spawn(process.execPath, ['server/server.js'], options),
];
const stop = (code = 0) => {
  children.forEach((child) => child.kill());
  process.exit(code);
};
children.forEach((child) => child.on('exit', (code) => stop(code ?? 0)));
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
