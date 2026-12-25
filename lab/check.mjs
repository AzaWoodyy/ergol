// Seeds the local Rocket.Chat server and proves the API path a custom client needs:
// personal access tokens, rooms, real-time messages, threads and permissions.
// Run: node --env-file=.env check.mjs   (safe to repeat)
import { createHash } from 'node:crypto';

const BASE = 'http://localhost:3300';
const { ADMIN_PASSWORD, USER_PASSWORD } = process.env;
const run = Date.now().toString(36);
let failed = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (name, ok, detail = '') => {
	if (!ok) failed++;
	console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

async function api(auth, method, path, body, extra = {}) {
	const res = await fetch(`${BASE}/api/v1/${path}`, {
		method,
		headers: {
			'content-type': 'application/json',
			...(auth && { 'X-User-Id': auth.userId, 'X-Auth-Token': auth.token }),
			...extra,
		},
		body: body && JSON.stringify(body),
	});
	return { status: res.status, limit: res.headers.get('x-ratelimit-limit'), ...(await res.json().catch(() => ({}))) };
}

async function login(user, password) {
	const r = await api(null, 'POST', 'login', { user, password });
	if (!r.data) throw new Error(`login ${user}: ${r.status} ${r.error ?? r.message}`);
	return { userId: r.data.userId, token: r.data.authToken };
}

// Minimal DDP client: login with a token, subscribe, collect stream events.
function realtime(token) {
	const ws = new WebSocket(`${BASE.replace('http', 'ws')}/websocket`);
	const events = [];
	const waiting = new Map();
	let id = 0;
	const send = (msg) => ws.send(JSON.stringify(msg));
	const request = (msg) =>
		new Promise((resolve, reject) => {
			const key = String(++id);
			const timer = setTimeout(() => reject(new Error(`timeout: ${msg.method ?? msg.name}`)), 8000);
			waiting.set(key, (value) => (clearTimeout(timer), resolve(value)));
			send({ ...msg, id: key });
		});
	const ready = new Promise((resolve, reject) => {
		ws.onopen = () => send({ msg: 'connect', version: '1', support: ['1'] });
		ws.onerror = () => reject(new Error('websocket error'));
		ws.onmessage = ({ data }) => {
			const m = JSON.parse(data);
			if (m.msg === 'ping') send({ msg: 'pong' });
			else if (m.msg === 'connected') resolve();
			else if (m.msg === 'result') waiting.get(m.id)?.(m);
			else if (m.msg === 'ready') m.subs.forEach((s) => waiting.get(s)?.(m));
			else if (m.msg === 'nosub') waiting.get(m.id)?.(m);
			else if (m.msg === 'changed') events.push({ at: performance.now(), stream: m.collection, ...m.fields });
		};
	});
	return {
		events,
		close: () => ws.close(),
		login: async () => (await ready, request({ msg: 'method', method: 'login', params: [{ resume: token }] })),
		subscribe: (name, key) => request({ msg: 'sub', name, params: [key, false] }),
		until: async (test, ms = 5000) => {
			const end = performance.now() + ms;
			while (performance.now() < end) {
				const hit = events.find(test);
				if (hit) return hit;
				await sleep(10);
			}
		},
	};
}

const admin = await login('labadmin', ADMIN_PASSWORD);

const people = [
	['alice', 'Alice Martin'],
	['bob', 'Bob Durand'],
	['chloe', 'Chloé Petit'],
];
for (const [username, name] of people) {
	const found = await api(admin, 'GET', `users.info?username=${username}`);
	if (found.success) continue;
	const made = await api(admin, 'POST', 'users.create', {
		username, name, email: `${username}@example.test`, password: USER_PASSWORD, verified: true, joinDefaultChannels: true,
	});
	if (!made.success) throw new Error(`create ${username}: ${JSON.stringify(made)}`);
}
const [alice, bob, chloe] = await Promise.all(people.map(([u]) => login(u, USER_PASSWORD)));

async function room(kind, name, members) {
	const made = await api(admin, 'POST', `${kind}.create`, { name, members });
	const key = kind === 'groups' ? 'group' : 'channel';
	if (made.success) return made[key]._id;
	const info = await api(admin, 'GET', `${kind}.info?roomName=${name}`);
	if (!info.success) throw new Error(`${kind} ${name}: ${JSON.stringify(made)}`);
	return info[key]._id;
}
const channel = await room('channels', 'equipe-web', ['alice', 'bob', 'chloe']);
const group = await room('groups', 'projet-prive', ['alice', 'bob']);
const dm = (await api(alice, 'POST', 'im.create', { username: 'bob' })).room._id;

// A normal user creates a personal token, as each person would for the client.
// The server asks to confirm the password for this step.
const confirm = { 'x-2fa-method': 'password', 'x-2fa-code': createHash('sha256').update(USER_PASSWORD).digest('hex') };
const pat = await api(alice, 'POST', 'users.generatePersonalAccessToken', { tokenName: `lab-${run}`, bypassTwoFactor: true }, confirm);
check('normal user can create a personal access token', pat.success, pat.error);
const client = { userId: alice.userId, token: pat.token };

const me = await api(client, 'GET', 'me');
check('REST accepts the personal token', me.username === 'alice', me.error);
const subs = await api(client, 'GET', 'subscriptions.get');
const types = new Set(subs.update?.map((s) => s.t));
check('channels, private groups and DMs are listed', ['c', 'p', 'd'].every((t) => types.has(t)), `${subs.update?.length} rooms`);

const rt = realtime(pat.token);
const session = await rt.login();
check('WebSocket accepts the personal token', !session.error, session.error?.message);
for (const rid of [channel, group, dm]) await rt.subscribe('stream-room-messages', rid);
await rt.subscribe('stream-notify-user', `${alice.userId}/subscriptions-changed`);

for (const [label, rid] of [['channel', channel], ['private group', group], ['DM', dm]]) {
	const start = performance.now();
	const sent = await api(bob, 'POST', 'chat.sendMessage', { message: { rid, msg: `Salut depuis ${label} ${run}` } });
	const got = sent.success && (await rt.until((e) => e.args?.[0]?._id === sent.message._id));
	check(`message arrives live: ${label}`, !!got, got ? `${Math.round(got.at - start)} ms` : `${sent.status} ${sent.error}`);
}

const root = await api(client, 'POST', 'chat.sendMessage', { message: { rid: channel, msg: `Sujet du fil ${run}` } });
check('client can send with its token', root.success, root.error);
if (root.success) {
	const reply = await api(bob, 'POST', 'chat.sendMessage', { message: { rid: channel, tmid: root.message._id, msg: 'Réponse dans le fil' } });
	const live = await rt.until((e) => e.args?.[0]?._id === reply.message?._id);
	check('thread reply arrives live', live?.args[0].tmid === root.message._id);
	const thread = await api(client, 'GET', `chat.getThreadMessages?tmid=${root.message._id}`);
	check('thread can be read back', thread.messages?.some((m) => m._id === reply.message?._id), `limit ${thread.limit}`);
	const edit = await api(client, 'POST', 'chat.update', { roomId: channel, msgId: root.message._id, text: `Sujet modifié ${run}` });
	const react = await api(client, 'POST', 'chat.react', { messageId: root.message._id, emoji: ':tada:', shouldReact: true });
	check('edit and reaction work', edit.success && react.success, edit.error ?? react.error);
}
check('unread counters are pushed live', !!(await rt.until((e) => e.eventName?.endsWith('subscriptions-changed') && e.args?.[1]?.unread > 0)));

const denied = await api(chloe, 'GET', `groups.history?roomId=${group}`);
check('a non-member cannot read the private group', denied.success === false, denied.error);

const history = await api(client, 'GET', `channels.history?roomId=${channel}&count=20`);
console.log(`INFO  history quota: ${history.limit ?? 'no header'} calls per window`);
const days = await api(admin, 'GET', 'settings/Cloud_Workspace_AirGapped_Restrictions_Remaining_Days');
console.log(`INFO  days before write restriction: ${days.value}`);

await api(client, 'POST', 'users.removePersonalAccessToken', { tokenName: `lab-${run}` }, confirm);
rt.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exitCode = failed ? 1 : 0;
