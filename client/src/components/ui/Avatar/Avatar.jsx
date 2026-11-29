import { memo } from 'react';
import { initials } from '../../../lib/format';
import './Avatar.css';

function Avatar({ user, size = 36, online, square = false, label }) {
  const color = user ? user.color || 'violet' : 'violet';
  return (
    <span
      className={`avatar avatar--${color}${square ? ' avatar--square' : ''}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      aria-hidden={label ? undefined : 'true'}
    >
      {label ?? initials(user ? user.name : '?')}
      {online !== undefined && <span className={`avatar__dot${online ? ' avatar__dot--on' : ''}`} key={String(online)} />}
    </span>
  );
}

export default memo(Avatar);
