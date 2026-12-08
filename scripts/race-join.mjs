// Demo for the defense: two players try to take the LAST free seat at the same moment.
//   npm run demo:race -- <ROOM_CODE> [--url=http://localhost:3001]
// Expected: exactly one gets {ok:true}, the other gets ROOM_FULL.
import { io } from 'socket.io-client';

const code = process.argv.slice(2).find((a) => !a.startsWith('--'));
const url = process.argv.find((a) => a.startsWith('--url='))?.slice(6) ?? 'http://localhost:3001';
if (!code) {
  console.error('Usage: npm run demo:race -- <ROOM_CODE>');
  process.exit(1);
}

const connect = () =>
  new Promise((resolve, reject) => {
    const socket = io(url, { transports: ['websocket'] });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });

const before = await fetch(`${url}/api/rooms/${code}`).then((r) => r.json());
console.log(`Room ${code} before: ${before.playerCount}/${before.maxPlayers} (${before.status})`);

const [eve, fox] = await Promise.all([connect(), connect()]);
// Both join events leave at the same time.
const [a, b] = await Promise.all([
  eve.emitWithAck('room:join', { code, name: 'Eve' }),
  fox.emitWithAck('room:join', { code, name: 'Fox' }),
]);
console.log('Eve ->', a.ok ? 'JOINED' : a.error);
console.log('Fox ->', b.ok ? 'JOINED' : b.error);

const after = await fetch(`${url}/api/rooms/${code}`).then((r) => r.json());
console.log(`Room ${code} after:  ${after.playerCount}/${after.maxPlayers} (${after.status})`);
console.log('Keeping the joined player in the room for 60 s… (Ctrl+C to stop)');
setTimeout(() => process.exit(0), 60_000);
