import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import EmptyState from '../../components/chat/EmptyState/EmptyState';

/** Shown when a loader or a page throws. */
export default function ErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error && error.status === 0
      ? error.message
      : 'Something went wrong. Please try again.';

  return (
    <div style={{ minHeight: '100%', display: 'flex' }}>
      <EmptyState
        icon="⚠️"
        title="Something broke"
        actions={
          <>
            <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
              Reload
            </button>
            <Link to="/">Home</Link>
          </>
        }
      >
        {message}
      </EmptyState>
    </div>
  );
}
