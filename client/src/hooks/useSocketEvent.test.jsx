import { StrictMode } from 'react';
import { act, render } from '@testing-library/react';
import { EventEmitter } from 'events';
import { useSocketEvent } from './useSocketEvent';

function Listener({ socket, onMessage }) {
  useSocketEvent(socket, 'message:new', onMessage);
  return null;
}

describe('useSocketEvent', () => {
  test('StrictMode mounts twice but leaves exactly one listener', () => {
    const socket = new EventEmitter();
    const onMessage = jest.fn();
    render(
      <StrictMode>
        <Listener socket={socket} onMessage={onMessage} />
      </StrictMode>
    );
    expect(socket.listenerCount('message:new')).toBe(1);

    act(() => socket.emit('message:new', { id: 1 }));
    expect(onMessage).toHaveBeenCalledTimes(1);
  });

  test('re-renders reuse the listener but call the latest handler', () => {
    const socket = new EventEmitter();
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = render(<Listener socket={socket} onMessage={first} />);
    rerender(<Listener socket={socket} onMessage={second} />);

    expect(socket.listenerCount('message:new')).toBe(1);
    act(() => socket.emit('message:new', {}));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  test('unmounting removes the listener (no leaks)', () => {
    const socket = new EventEmitter();
    const { unmount } = render(<Listener socket={socket} onMessage={() => {}} />);
    unmount();
    expect(socket.listenerCount('message:new')).toBe(0);
  });
});
