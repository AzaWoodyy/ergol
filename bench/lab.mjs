// What the benchmark needs of the local server. Run it with the lab's passwords:
//   node --env-file=<main checkout>/lab/.env lab.mjs room          makes the room `bench`, with 60 messages
//   node --env-file=… lab.mjs send SECS                            writes there once a second
//   node --env-file=… lab.mjs sign-in SERVICE                      signs a build of ours in as alice, in the keychain
//   node --env-file=… lab.mjs official PORT                        the same for the official app, over its debugging port
//   node --env-file=… lab.mjs drop SERVICE                         removes the room and the keychain entry
// The admin writes, for the server lets one write faster than ten calls a minute.
import { spawn } from 'node:child_process';

const BASE = 'http://localhost:3300';
const [what, arg] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINES = [
  'Salut à tous, la maquette est prête.', 'Je regarde ça cet après-midi.', '*Bien vu*, je corrige le titre.', 'Le détail est sur https://example.com/plan',
  'On garde la barre de gauche ? Elle prend de la place dans une petite fenêtre, mais tout le monde la trouve pratique.', 'Oui :thumbsup:', '`npm test` passe chez moi.', 'Je fais la suite demain matin.',
];

async function call(auth, method, path, body) {
  const r = await fetch(`${BASE}/api/v1/${path}`, { method, headers: { 'content-type': 'application/json', ...auth }, body: body && JSON.stringify(body) });
  const got = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${path}: ${r.status} ${got.error ?? got.message ?? ''}`);
  return got;
}
async function login(user, password) {
  const { data } = await call({}, 'POST', 'login', { user, password });
  return { id: data.userId, token: data.authToken, auth: { 'X-User-Id': data.userId, 'X-Auth-Token': data.authToken } };
}
const admin = () => login('labadmin', process.env.ADMIN_PASSWORD);
const alice = () => login('alice', process.env.USER_PASSWORD);
const say = (who, room, i) => call(who.auth, 'POST', 'chat.postMessage', { roomId: room, text: `${LINES[i % LINES.length]} (${i + 1})` });
const run = (program, args, input) => new Promise((done) => { const p = spawn(program, args, { stdio: ['pipe', 'ignore', 'ignore'] }); p.on('exit', done); p.stdin.end(input); });

if (what === 'room') {
  const [a, b] = [await admin(), await alice()];
  const { channel } = await call(a.auth, 'POST', 'channels.create', { name: 'bench' });
  await call(a.auth, 'POST', 'channels.invite', { roomId: channel._id, userId: b.id });
  for (let i = 0; i < 60; i++) await say(a, channel._id, i);
} else if (what === 'send') {
  const a = await admin();
  const { channel } = await call(a.auth, 'GET', 'channels.info?roomName=bench');
  const from = Date.now(); let late = 0;
  for (let i = 0; i < +arg; i++) { await say(a, channel._id, i); late = Math.max(late, Date.now() - from - i * 1000); await sleep(Math.max(0, from + (i + 1) * 1000 - Date.now())); }
  console.log(`sent=${arg} slowest_ms=${late}`);
} else if (what === 'sign-in') {
  const { id, token } = await alice();
  const hex = Buffer.from(JSON.stringify([{ server: BASE, user: id, token }])).toString('hex');
  process.exit(await run('/usr/bin/security', ['-i'], `add-generic-password -U -s ${arg} -a sign-in -X ${hex}\n`));
} else if (what === 'official') {
  const { id, token } = await alice();
  const pages = await (await fetch(`http://127.0.0.1:${arg}/json/list`)).json();
  const page = pages.find((p) => p.url.startsWith(BASE));
  if (!page) throw new Error('the official app does not show the server yet');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  const until = new Date(Date.now() + 30 * 864e5).toString();
  const items = { 'Meteor.userId': id, 'Meteor.loginToken': token, 'Meteor.loginTokenExpires': until };
  const expression = `for (const [k, v] of Object.entries(${JSON.stringify(items)})) localStorage.setItem(k, v); location.href = '/channel/bench'`;
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression } }));
  await new Promise((r) => (ws.onmessage = r));
  ws.close();
} else if (what === 'drop') {
  const a = await admin();
  await call(a.auth, 'POST', 'channels.delete', { roomName: 'bench' });
  await run('/usr/bin/security', ['delete-generic-password', '-s', arg, '-a', 'sign-in']);
}
