import './Reactions.css';

/** Reaction chips under a message; tapping one toggles your reaction. */
export default function Reactions({ reactions, me, onToggle }) {
  const entries = Object.entries(reactions || {}).filter(([, users]) => users.length);
  if (!entries.length) return null;
  return (
    <div className="reactions">
      {entries.map(([emoji, users]) => {
        const mine = users.includes(me);
        return (
          <button
            key={emoji}
            type="button"
            className={`reaction${mine ? ' reaction--mine' : ''}`}
            onClick={() => onToggle(emoji)}
            aria-pressed={mine}
            aria-label={`${emoji} ${users.length}${mine ? ', including you' : ''}`}
          >
            <span key={users.length} className="reaction__emoji">
              {emoji}
            </span>
            {users.length}
          </button>
        );
      })}
    </div>
  );
}
