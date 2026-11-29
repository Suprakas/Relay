import './Badge.css';

// The key makes React remount the badge when the number changes, which replays the pop.
export default function Badge({ count }) {
  if (!count) return null;
  return (
    <span className="badge" key={count}>
      {count > 99 ? '99+' : count}
    </span>
  );
}
