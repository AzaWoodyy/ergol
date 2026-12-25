// The lab as from far away: listens on this Mac and passes everything to the lab, each way some milliseconds late.
//   node lab/slow.mjs [MS=40] [PORT=3301]   then use http://localhost:3301
import net from 'node:net';

const ms = Number(process.argv[2] ?? 40);
const port = Number(process.argv[3] ?? 3301);

// Later chunks never pass earlier ones: timers of one delay fire in their order.
const late = (from, to) => {
	from.on('data', (chunk) => setTimeout(() => to.writable && to.write(chunk), ms));
	from.on('end', () => setTimeout(() => to.end(), ms));
	from.on('error', () => to.destroy());
};

net.createServer((near) => {
	const far = net.connect(3300, '127.0.0.1');
	late(near, far);
	late(far, near);
}).listen(port, '127.0.0.1', () => console.error(`the lab, ${ms} ms late each way, on http://localhost:${port}`));
