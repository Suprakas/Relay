import { redirect } from 'react-router';
import { session } from '../lib/session';

/**
 * Route middleware (React Router v8 data mode). It runs on every navigation,
 * before loaders and before anything renders, so a protected page never
 * flashes for a signed-out visitor.
 */

// Root: on the first navigation, restore the session from the saved token.
export async function sessionMiddleware() {
  await session.restore();
}

export async function requireAuth({ request }) {
  if (!session.getState().user) {
    const url = new URL(request.url);
    throw redirect(`/login?next=${encodeURIComponent(url.pathname + url.search)}`);
  }
}

export async function redirectIfAuthenticated() {
  if (session.getState().user) throw redirect('/chat');
}

/** Only follow ?next= to paths inside this app (no open redirects). */
export function safeNextPath(next) {
  if (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')) return next;
  return '/chat';
}
