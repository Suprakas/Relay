import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const NEAR_BOTTOM = 120;

/**
 * Keeps the message list pinned to the newest message, unless the user has
 * scrolled up to read older ones. Then it shows a "new messages" button instead.
 */
export function useAutoScroll(listRef, { count, resetKey, lastIsMine }) {
  const atBottom = useRef(true);
  const [hasNew, setHasNew] = useState(false);

  const scrollToBottom = useCallback(
    (behavior = 'auto') => {
      const el = listRef.current;
      if (!el) return;
      el.scrollTo({ top: el.scrollHeight, behavior });
      atBottom.current = true;
      setHasNew(false);
    },
    [listRef]
  );

  const onScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
    if (atBottom.current) setHasNew(false);
  }, [listRef]);

  // Opening another chat jumps straight to its newest message.
  useLayoutEffect(() => {
    scrollToBottom();
  }, [resetKey, scrollToBottom]);

  useEffect(() => {
    if (!count) return;
    // My own message always scrolls; other people's only if I'm at the bottom.
    if (atBottom.current || lastIsMine) scrollToBottom('smooth');
    else setHasNew(true);
  }, [count, lastIsMine, scrollToBottom]);

  return { onScroll, hasNew, scrollToBottom };
}
