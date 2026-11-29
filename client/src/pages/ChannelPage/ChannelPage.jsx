import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router';
import { useChat, useChatActions } from '../../context/ChatContext';
import { channelTitle, isJoined, peerIdOf, typingNames } from '../../context/selectors';
import { lastSeenLabel } from '../../lib/format';
import ChatHeader from '../../components/chat/ChatHeader/ChatHeader';
import MessageList from '../../components/chat/MessageList/MessageList';
import TypingIndicator from '../../components/chat/TypingIndicator/TypingIndicator';
import MessageComposer from '../../components/chat/MessageComposer/MessageComposer';
import EmptyState from '../../components/chat/EmptyState/EmptyState';
import Button from '../../components/ui/Button/Button';

const EMPTY = [];

export default function ChannelPage() {
  const { channelId } = useParams();
  const state = useChat();
  const actions = useChatActions();
  const { openModal } = useOutletContext();
  const navigate = useNavigate();
  const channel = state.channels[channelId];
  const joined = Boolean(channel && isJoined(channel, state.me));

  // Becoming the open chat clears its unread count and loads its messages.
  useEffect(() => {
    actions.openChannel(channelId);
    return () => actions.openChannel(null);
  }, [channelId, joined, actions]);

  if (!channel) {
    return (
      <EmptyState icon="🔍" title="Chat not found" actions={<Link to="/chat">Back to chats</Link>}>
        It may have been removed, or the link is wrong.
      </EmptyState>
    );
  }

  const title = channelTitle(channel, state);
  const typing = typingNames(state, channelId);
  const isDm = channel.type === 'dm';
  const peer = isDm ? state.users[peerIdOf(channel, state.me)] : null;
  const peerOnline = Boolean(peer && state.online[peer.id]);

  let subtitle;
  let tone;
  if (isDm) {
    if (typing) [subtitle, tone] = ['typing…', 'typing'];
    else if (peerOnline) [subtitle, tone] = ['online', 'online'];
    else subtitle = peer ? lastSeenLabel(peer.lastSeen) : '';
  } else {
    const onlineCount = channel.members.filter((id) => state.online[id]).length;
    subtitle = `${channel.members.length} member${channel.members.length === 1 ? '' : 's'} · ${onlineCount} online`;
  }

  const confirmLeave = () =>
    openModal({
      type: 'confirm',
      title: `Leave #${channel.name}?`,
      body: 'You’ll stop getting its messages. You can join again anytime.',
      confirmLabel: 'Leave',
      onConfirm: async () => {
        await actions.leaveChannel(channel.id);
        navigate('/chat');
      },
    });

  return (
    <>
      <ChatHeader
        title={isDm ? title : `# ${title}`}
        subtitle={subtitle}
        subtitleTone={tone}
        channel={channel}
        peer={peer}
        peerOnline={peerOnline}
        members={isDm ? null : channel.members.map((id) => state.users[id]).filter(Boolean)}
        onLeave={!isDm && joined ? confirmLeave : null}
      />

      {joined ? (
        <>
          <MessageList
            channelId={channelId}
            messages={state.messages[channelId] || EMPTY}
            status={state.loadState[channelId]}
            users={state.users}
            me={state.me}
            onReact={actions.toggleReaction}
            onRetry={actions.retryMessage}
            onReload={() => actions.loadMessages(channelId, { force: true })}
          />
          <TypingIndicator text={typing} />
          <MessageComposer
            channelId={channelId}
            placeholder={isDm ? `Message ${title}` : `Message #${title}`}
            onSend={(text) => actions.sendMessage(channelId, text)}
            onTypingStart={actions.startTyping}
            onTypingStop={actions.stopTyping}
          />
        </>
      ) : (
        <JoinPrompt channel={channel} onJoin={() => actions.joinChannel(channel.id)} />
      )}
    </>
  );
}

function JoinPrompt({ channel, onJoin }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const join = async () => {
    setBusy(true);
    try {
      await onJoin();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <EmptyState
      icon="#"
      title={`Join #${channel.name}`}
      actions={
        <Button onClick={join} loading={busy}>
          Join channel
        </Button>
      }
    >
      {error || channel.description || 'Join to read and send messages.'}
    </EmptyState>
  );
}
