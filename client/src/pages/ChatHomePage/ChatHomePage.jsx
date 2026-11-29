import { useOutletContext } from 'react-router';
import EmptyState from '../../components/chat/EmptyState/EmptyState';
import Button from '../../components/ui/Button/Button';

export default function ChatHomePage() {
  const { openModal } = useOutletContext();
  return (
    <EmptyState
      title="Start the conversation"
      actions={
        <>
          <Button onClick={() => openModal({ type: 'newChat' })}>✎ New chat</Button>
          <Button variant="secondary" onClick={() => openModal({ type: 'createChannel' })}>
            # Create channel
          </Button>
        </>
      }
    >
      Pick a channel or start a private chat.
    </EmptyState>
  );
}
