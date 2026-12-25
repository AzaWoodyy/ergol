// Opens the app on the lab, signed in as one of its users, without touching the keychain:
//   node --env-file=<main checkout>/lab/.env lab/open.mjs alice [--bundle] [options of the app]
// `alice+bob` opens two servers in one window. With --bundle it opens what `./install.sh build` made, which can show notifications.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [user = 'alice', ...given] = process.argv.slice(2);
const rest = given.filter((a) => a !== '--bundle');
const binary = given.length > rest.length ? '../build/Rocketchat Client.app/Contents/MacOS/rocketchat' : '../build/rocketchat';
const server = 'http://localhost:3300';
const { USER_PASSWORD, ADMIN_PASSWORD, ...env } = process.env;
for (const [i, name] of user.split('+').entries()) {
  const answer = await fetch(`${server}/api/v1/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ user: name, password: USER_PASSWORD }),
  });
  const { data } = await answer.json();
  if (!data) throw new Error(`${name} cannot sign in (${answer.status})`);
  const end = i ? `_${i + 1}` : '';
  // Another address of the same server stands for a second one.
  env[`ROCKETCHAT_SERVER${end}`] = i ? 'http://127.0.0.1:3300' : server;
  env[`ROCKETCHAT_USER${end}`] = data.userId;
  env[`ROCKETCHAT_TOKEN${end}`] = data.authToken;
}
const app = spawn(fileURLToPath(new URL(binary, import.meta.url)), rest, {
  stdio: 'inherit',
  env,
});
app.on('exit', (code) => process.exit(code ?? 1));
