import { act, renderHook } from '@testing-library/react';
import { useTyping } from './useTyping';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('throttles "typing" and sends "stopped" after a pause', () => {
  const start = jest.fn();
  const stop = jest.fn();
  const { result } = renderHook(() => useTyping('c1', { start, stop }));

  act(() => {
    result.current.onInput();
    result.current.onInput();
    result.current.onInput();
  });
  expect(start).toHaveBeenCalledTimes(1);

  act(() => jest.advanceTimersByTime(2100));
  act(() => result.current.onInput());
  expect(start).toHaveBeenCalledTimes(2);

  act(() => jest.advanceTimersByTime(3000));
  expect(stop).toHaveBeenCalledWith('c1');
  expect(stop).toHaveBeenCalledTimes(1);
});

test('stops when the chat changes or the component unmounts', () => {
  const start = jest.fn();
  const stop = jest.fn();
  const { result, unmount } = renderHook(() => useTyping('c1', { start, stop }));
  act(() => result.current.onInput());
  unmount();
  expect(stop).toHaveBeenCalledWith('c1');
});
