const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function formatTime(value) {
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function dayLabel(value, now = new Date()) {
  const diff = Math.round((startOfDay(now) - startOfDay(new Date(value))) / DAY);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return new Date(value).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' });
}

// Sidebar time: "10:42" today, "Yesterday", or "Mon".
export function shortStamp(value, now = new Date()) {
  const diff = Math.round((startOfDay(now) - startOfDay(new Date(value))) / DAY);
  if (diff === 0) return formatTime(value);
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return new Date(value).toLocaleDateString([], { weekday: 'short' });
  return new Date(value).toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export function lastSeenLabel(value, now = Date.now()) {
  if (!value) return 'offline';
  const minutes = Math.floor((now - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'last seen just now';
  if (minutes < 60) return `last seen ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `last seen ${hours}h ago`;
  return `last seen ${shortStamp(value)}`;
}

export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function sameDay(a, b) {
  return startOfDay(new Date(a)) === startOfDay(new Date(b));
}
