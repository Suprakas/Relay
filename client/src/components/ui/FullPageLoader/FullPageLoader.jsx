import './FullPageLoader.css';

export default function FullPageLoader() {
  return (
    <div className="page-loader" role="status">
      <div className="page-loader__logo" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <span className="visually-hidden">Loading Relay</span>
    </div>
  );
}
