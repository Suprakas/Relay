import { useEffect, useRef } from 'react';

/**
 * Keeps the connection status in sync with the socket and the browser.
 * The "ready" step (rooms joined, data reloaded) is handled by ChatContext
 * when the server sends session:ready.
 */
export function useConnection(socket, { onStatus, onUnauthorized }) {
  const callbacks = useRef({ onStatus, onUnauthorized });
  callbacks.current = { onStatus, onUnauthorized };

  useEffect(() => {
    if (!socket) return undefined;
    const status = (s) => callbacks.current.onStatus(s);

    const onDisconnect = (reason) => {
      // "io client disconnect" means we closed it on purpose (log out).
      status(reason === 'io client disconnect' ? 'offline' : 'reconnecting');
    };
    const onConnectError = (err) => {
      if (err && err.message === 'unauthorized') callbacks.current.onUnauthorized();
      else status(navigator.onLine === false ? 'offline' : 'reconnecting');
    };
    const onReconnectAttempt = () => status('reconnecting');
    const onOffline = () => status('offline');
    const onOnline = () => {
      status('reconnecting');
      if (!socket.connected) socket.connect();
    };

    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    return () => {
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [socket]);
}
