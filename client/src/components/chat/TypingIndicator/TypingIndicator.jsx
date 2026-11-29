import './TypingIndicator.css';

export default function TypingIndicator({ text }) {
  return (
    <div className="typing" aria-live="polite">
      {text && (
        <>
          <span className="typing__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {text}
        </>
      )}
    </div>
  );
}
