import './Button.css';

export default function Button({ variant = 'primary', loading = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`btn btn--${variant} ${className}`}
      disabled={loading || props.disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <span className="btn__spinner" aria-hidden="true" />}
      <span className="btn__label">{children}</span>
    </button>
  );
}
