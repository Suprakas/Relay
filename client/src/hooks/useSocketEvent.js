import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Listens to one socket event for as long as the component is mounted.
 *
 * - The cleanup always removes exactly the listener this effect added, so
 *   StrictMode's mount -> unmount -> mount leaves one listener, not two.
 * - The handler is read through a ref, so a new handler function on every
 *   render doesn't remove and re-add the listener.
 */
export function useSocketEvent(socket, event, handler) {
  const handlerRef = useRef(handler);

  useLayoutEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!socket) return undefined;
    const listener = (...args) => handlerRef.current(...args);
    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [socket, event]);
}
