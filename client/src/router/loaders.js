import { redirect } from 'react-router';
import { api } from '../lib/api';
import { session } from '../lib/session';

export const homeLoader = () => redirect(session.getState().user ? '/chat' : '/login');

// Starting data for the chat screen. After this, live updates arrive over the
// socket and are kept in ChatContext, so there's only one source of truth.
export async function chatLoader() {
  const [{ channels }, { users }] = await Promise.all([api.get('/channels'), api.get('/users')]);
  return { channels, users };
}

// Switching chats changes the URL but must not refetch the sidebar.
export const keepChatData = () => false;
