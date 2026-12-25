// Opens the app on the lab, signed in as one of its users, without touching the keychain:
//   node --env-file=<main checkout>/lab/.env lab/open.mjs alice [--bundle] [options of the app]
// With --bundle it opens what `./install.sh build` made, which can show notifications.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [user = 'alice', ...given] = process.argv.slice(2);
const rest = given.filter((a) => a !== '--bundle');
const binary = given.length > rest.length ? '../build/Rocketchat Client.app/Contents/MacOS/rocketchat' : '../build/rocketchat';
const server = 'http://localhost:3300';
const answer = await fetch(`${server}/api/v1/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ user, password: process.env.USER_PASSWORD }),
});
const { data } = await answer.json();
if (!data) throw new Error(`${user} cannot sign in (${answer.status})`);
const { USER_PASSWORD, ADMIN_PASSWORD, ...env } = process.env;
const app = spawn(fileURLToPath(new URL(binary, import.meta.url)), rest, {
  stdio: 'inherit',
  env: { ...env, ROCKETCHAT_SERVER: server, ROCKETCHAT_USER: data.userId, ROCKETCHAT_TOKEN: data.authToken },
});
app.on('exit', (code) => process.exit(code ?? 1));
