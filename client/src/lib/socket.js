import { io } from 'socket.io-client';
import { SOCKET_URL } from './appConfig';

// One socket per signed-in session. The token goes in the handshake, and the
// auth callback re-reads it on every reconnect.
export function createSocket(getToken) {
  return io(SOCKET_URL, {
    autoConnect: false,
    transports: ['websocket'],
    auth: (cb) => cb({ token: getToken() }),
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
  });
}
