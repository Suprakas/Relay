import { Link } from 'react-router';
import EmptyState from '../../components/chat/EmptyState/EmptyState';

export default function NotFoundPage() {
  return (
    <div style={{ minHeight: '100%', display: 'flex' }}>
      <EmptyState icon="🧭" title="Page not found" actions={<Link to="/">Go to Relay</Link>}>
        This page doesn’t exist.
      </EmptyState>
    </div>
  );
}
