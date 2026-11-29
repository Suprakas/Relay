import { memo } from 'react';

function SystemMessage({ text }) {
  const icon = text.includes(' left ') ? '👋' : '🎉';
  return (
    <div className="sys-msg">
      <span>
        {icon} {text}
      </span>
    </div>
  );
}

export default memo(SystemMessage);
