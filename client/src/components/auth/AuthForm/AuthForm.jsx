import { useState } from 'react';
import Button from '../../ui/Button/Button';
import './AuthForm.css';

const COLORS = ['violet', 'pink', 'green', 'amber', 'sky'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same rules as the server, so most mistakes are caught before a request.
export function validate(mode, values) {
  const errors = {};
  if (mode === 'signup' && values.name.trim().length < 2) errors.name = 'Enter at least 2 characters';
  if (!EMAIL.test(values.email.trim())) errors.email = 'Enter a valid email';
  if (mode === 'signup' && values.password.length < 8) errors.password = 'Use at least 8 characters';
  if (mode === 'login' && !values.password) errors.password = 'Enter your password';
  return errors;
}

/**
 * Log in and sign up share one form; sign up adds a name and an avatar colour.
 * onSubmit should throw an error with optional per-field `details` on failure.
 */
export default function AuthForm({ mode, onSubmit, demo }) {
  const [values, setValues] = useState({ name: '', email: '', password: '', color: 'violet' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);

  const isSignup = mode === 'signup';

  const update = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
    setFormError('');
  };

  const fail = () => setShake(true);

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(mode, values);
    setErrors(found);
    if (Object.keys(found).length) return fail();

    setBusy(true);
    setFormError('');
    try {
      await onSubmit(isSignup ? values : { email: values.email, password: values.password });
    } catch (err) {
      setErrors(err.details || {});
      if (!err.details || !Object.keys(err.details).length) setFormError(err.message);
      setBusy(false);
      fail();
    }
  };

  const field = (name, label, props) => (
    <label className="field">
      <span className="field__label">{label}</span>
      <input
        className="field__input"
        name={name}
        value={values[name]}
        onChange={update(name)}
        aria-invalid={errors[name] ? true : undefined}
        {...props}
      />
      {errors[name] && <span className="field__error">{errors[name]}</span>}
    </label>
  );

  return (
    <form className={`auth-form${shake ? ' auth-form--shake' : ''}`} onSubmit={submit} onAnimationEnd={() => setShake(false)} noValidate>
      {formError && (
        <p className="form-alert" role="alert">
          {formError}
        </p>
      )}

      {isSignup && field('name', 'Display name', { autoComplete: 'nickname', maxLength: 40, placeholder: 'Suprakash' })}
      {field('email', 'Email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}

      <div className="auth-form__password">
        {field('password', 'Password', {
          type: showPassword ? 'text' : 'password',
          autoComplete: isSignup ? 'new-password' : 'current-password',
          placeholder: isSignup ? 'At least 8 characters' : '••••••••',
        })}
        <button
          type="button"
          className="auth-form__eye"
          onClick={() => setShowPassword((s) => !s)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? '🙈' : '👁️'}
        </button>
      </div>

      {isSignup && (
        <div className="field">
          <span className="field__label">Pick your colour</span>
          <div className="auth-form__colors">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`auth-form__color avatar--${c}${values.color === c ? ' is-on' : ''}`}
                onClick={() => setValues((v) => ({ ...v, color: c }))}
                aria-label={c}
                aria-pressed={values.color === c}
              />
            ))}
          </div>
        </div>
      )}

      <Button type="submit" loading={busy} className="auth-form__submit">
        {isSignup ? 'Create account 🎉' : 'Log in →'}
      </Button>

      {!isSignup && demo && (
        <div className="auth-form__demo">
          <div>
            <strong>✨ Try the demo</strong>
            <span>{demo.email} · password {demo.password}</span>
          </div>
          <button
            type="button"
            className="auth-form__demo-btn"
            onClick={() => {
              setValues((v) => ({ ...v, email: demo.email, password: demo.password }));
              setErrors({});
              setFormError('');
            }}
          >
            Use it
          </button>
        </div>
      )}
    </form>
  );
}
