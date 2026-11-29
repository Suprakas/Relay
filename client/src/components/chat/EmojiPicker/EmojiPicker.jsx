import { useEffect, useRef, useState } from 'react';
import './EmojiPicker.css';

const GROUPS = [
  { id: 'smileys', icon: '😀', emojis: '😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😎 🤩 🥳 😏 😌 🤔 🤨 😐 😮 😴 😢 😭 😤 😡 🤯 😱 🥺 🙄 😬 🤗'.split(' ') },
  { id: 'gestures', icon: '👍', emojis: '👍 👎 👌 ✌️ 🤞 🤟 🤙 👋 👏 🙌 🙏 💪 👀 🫶 🤝 ☝️ 👉 👈 ✋ 🤚 🖐️ ✍️ 🤷 🤦'.split(' ') },
  { id: 'hearts', icon: '❤️', emojis: '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💖 💗 💓 💞 💕 💯 ✨ 🔥 ⭐ 🌟 💥 🎉 🎊 🏆 🥇 🎯'.split(' ') },
  { id: 'things', icon: '☕', emojis: '☕ 🍕 🍔 🍟 🍩 🍪 🎂 🍿 🥤 🚀 💻 ⌨️ 📱 💡 📌 📎 ✅ ❌ ⚠️ 🐛 🛠️ 📅 ⏰ 🎧'.split(' ') },
];

/** A small built-in emoji picker (no library): four groups, click to insert. */
export default function EmojiPicker({ onPick, onClose }) {
  const [group, setGroup] = useState(GROUPS[0].id);
  const ref = useRef(null);

  useEffect(() => {
    const away = (e) => ref.current && !ref.current.contains(e.target) && !e.target.closest('[data-emoji-toggle]') && onClose();
    const esc = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [onClose]);

  const current = GROUPS.find((g) => g.id === group);

  return (
    <div className="emoji-picker" ref={ref}>
      <div className="emoji-picker__tabs" role="tablist">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g.id === group}
            className={g.id === group ? 'is-on' : ''}
            onClick={() => setGroup(g.id)}
          >
            {g.icon}
          </button>
        ))}
      </div>
      <div className="emoji-picker__grid">
        {current.emojis.map((emoji) => (
          <button key={emoji} type="button" onClick={() => onPick(emoji)} aria-label={emoji}>
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
