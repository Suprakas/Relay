import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLoaderData, useNavigate, useParams } from 'react-router';
import { ChatProvider, useChat, useChatActions } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/layout/Sidebar/Sidebar';
import ConnectionBanner from '../../components/layout/ConnectionBanner/ConnectionBanner';
import NewChatModal from '../../components/modals/NewChatModal/NewChatModal';
import CreateChannelModal from '../../components/modals/CreateChannelModal/CreateChannelModal';
import ConfirmModal from '../../components/modals/ConfirmModal/ConfirmModal';
import ProfileModal from '../../components/modals/ProfileModal/ProfileModal';
import './ChatPage.css';

/**
 * Layout for /chat. The loader gave us the starting channels and people;
 * from here ChatProvider keeps them live over the socket.
 */
export default function ChatPage() {
  const { channels, users } = useLoaderData();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Logged out (or the token expired): leave the chat. Unmounting ChatProvider
  // also closes the socket.
  useEffect(() => {
    if (!user) navigate('/login', { replace: true });
  }, [user, navigate]);

  if (!user) return null;

  return (
    <ChatProvider me={user.id} initialChannels={channels} initialUsers={users}>
      <ChatShell user={user} />
    </ChatProvider>
  );
}

function ChatShell({ user }) {
  const { channelId } = useParams();
  const state = useChat();
  const actions = useChatActions();
  const { updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [modal, setModal] = useState(null);
  const close = useCallback(() => setModal(null), []);

  const openDm = async (userId) => {
    const chat = await actions.openDm(userId);
    close();
    navigate(`/chat/${chat.id}`);
  };

  const createChannel = async (input) => {
    const channel = await actions.createChannel(input);
    close();
    navigate(`/chat/${channel.id}`);
  };

  const saveProfile = async (changes) => {
    const updated = await updateProfile(changes);
    actions.updateUser(updated);
  };

  return (
    <div className="chat-layout" data-view={channelId ? 'chat' : 'list'}>
      <Sidebar
        user={user}
        onNewChat={() => setModal({ type: 'newChat' })}
        onCreateChannel={() => setModal({ type: 'createChannel' })}
        onProfile={() => setModal({ type: 'profile' })}
      />

      <main className="chat-main">
        <ConnectionBanner status={state.connection} />
        {/* Child pages open dialogs (like "Leave channel") through the outlet context. */}
        <Outlet context={{ openModal: setModal }} />
      </main>

      {modal?.type === 'newChat' && (
        <NewChatModal users={state.users} me={state.me} online={state.online} onPick={openDm} onClose={close} />
      )}
      {modal?.type === 'createChannel' && <CreateChannelModal onCreate={createChannel} onClose={close} />}
      {modal?.type === 'profile' && <ProfileModal user={user} onSave={saveProfile} onLogout={logout} onClose={close} />}
      {modal?.type === 'confirm' && (
        <ConfirmModal title={modal.title} body={modal.body} confirmLabel={modal.confirmLabel} onConfirm={modal.onConfirm} onClose={close} />
      )}
    </div>
  );
}
