import { requireAuth, redirectIfAuthenticated, safeNextPath } from './middleware';
import { session } from '../lib/session';

const request = new Request('http://localhost/chat/abc?x=1');

afterEach(() => session.signOut());

async function thrown(fn) {
  try {
    await fn();
  } catch (e) {
    return e;
  }
  return null;
}

test('signed-out visitors are sent to /login, remembering where they were going', async () => {
  const res = await thrown(() => requireAuth({ request }));
  expect(res.status).toBe(302);
  expect(res.headers.get('Location')).toBe('/login?next=%2Fchat%2Fabc%3Fx%3D1');
});

test('signed-in users pass, and skip the login page', async () => {
  session.signIn({ token: 't', user: { id: 'u1', name: 'Priya' } });
  expect(await thrown(() => requireAuth({ request }))).toBeNull();
  const res = await thrown(() => redirectIfAuthenticated());
  expect(res.headers.get('Location')).toBe('/chat');
});

test('only follows ?next= inside the app', () => {
  expect(safeNextPath('/chat/abc')).toBe('/chat/abc');
  expect(safeNextPath('//evil.com')).toBe('/chat');
  expect(safeNextPath('https://evil.com')).toBe('/chat');
  expect(safeNextPath(null)).toBe('/chat');
});
