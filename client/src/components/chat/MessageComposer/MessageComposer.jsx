import { useRef, useState } from 'react';
import EmojiPicker from '../EmojiPicker/EmojiPicker';
import { useTyping } from '../../../hooks/useTyping';
import './MessageComposer.css';

const MAX_LENGTH = 2000;

/**
 * Message box. Enter sends, Shift+Enter adds a line. It reads only actions
 * (never chat state), so it doesn't re-render when messages arrive.
 */
export default function MessageComposer({ channelId, placeholder, onSend, onTypingStart, onTypingStop }) {
  const [text, setText] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const inputRef = useRef(null);
  const { onInput, stop } = useTyping(channelId, { start: onTypingStart, stop: onTypingStop });

  const resize = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  const send = () => {
    const value = text.trim();
    if (!value) return;
    onSend(value);
    setText('');
    stop();
    requestAnimationFrame(resize);
    inputRef.current?.focus();
  };

  const insertEmoji = (emoji) => {
    const el = inputRef.current;
    const start = el ? el.selectionStart : text.length;
    const end = el ? el.selectionEnd : text.length;
    const next = text.slice(0, start) + emoji + text.slice(end);
    setText(next);
    onInput();
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + emoji.length, start + emoji.length);
      resize();
    });
  };

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      {pickerOpen && <EmojiPicker onPick={insertEmoji} onClose={() => setPickerOpen(false)} />}
      <button
        type="button"
        className={`composer__emoji${pickerOpen ? ' is-on' : ''}`}
        onClick={() => setPickerOpen((o) => !o)}
        aria-label="Emoji"
        data-emoji-toggle
      >
        😊
      </button>
      <textarea
        ref={inputRef}
        className="composer__input"
        rows={1}
        value={text}
        maxLength={MAX_LENGTH}
        placeholder={placeholder}
        aria-label="Message"
        onChange={(e) => {
          setText(e.target.value);
          resize();
          if (e.target.value) onInput();
          else stop();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
        onBlur={stop}
      />
      <button type="submit" className="composer__send" disabled={!text.trim()} aria-label="Send">
        ➤
      </button>
    </form>
  );
}
