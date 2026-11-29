import { useCallback, useEffect, useRef } from 'react';

const RESEND_EVERY = 2000; // tell others "still typing" at most every 2 s
const STOP_AFTER = 3000; // no keys for 3 s means stopped

/**
 * Typing indicator for one chat: call onInput on every keystroke and stop()
 * when a message is sent. Events are throttled so typing a long sentence
 * sends a few events, not one per key.
 */
export function useTyping(channelId, { start, stop: sendStop }) {
  const lastSent = useRef(0);
  const idleTimer = useRef(null);
  const active = useRef(false);
  const fns = useRef({ start, sendStop });
  fns.current = { start, sendStop };

  const stop = useCallback(() => {
    clearTimeout(idleTimer.current);
    if (active.current) {
      active.current = false;
      lastSent.current = 0;
      fns.current.sendStop(channelId);
    }
  }, [channelId]);

  const onInput = useCallback(() => {
    const now = Date.now();
    if (!active.current || now - lastSent.current >= RESEND_EVERY) {
      active.current = true;
      lastSent.current = now;
      fns.current.start(channelId);
    }
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(stop, STOP_AFTER);
  }, [channelId, stop]);

  // Switching chats or leaving the page stops the indicator.
  useEffect(() => stop, [stop]);

  return { onInput, stop };
}
