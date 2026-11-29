import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import AuthForm from '../../components/auth/AuthForm/AuthForm';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { safeNextPath } from '../../router/middleware';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../../lib/appConfig';
import './AuthPage.css';

export default function AuthPage() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  const { setTheme } = useTheme();
  const mode = pathname.startsWith('/signup') ? 'signup' : 'login';

  const submit = async (values) => {
    const user = mode === 'signup' ? await signup(values) : await login(values);
    setTheme(user.theme); // the theme follows the account
    navigate(safeNextPath(params.get('next')), { replace: true });
  };

  const demo = DEMO_EMAIL && DEMO_PASSWORD ? { email: DEMO_EMAIL, password: DEMO_PASSWORD } : null;
  const keepNext = params.get('next') ? `?next=${encodeURIComponent(params.get('next'))}` : '';

  return (
    <main className="auth">
      <section className="auth__hero" aria-hidden="true">
        <div className="auth__brand">
          <span className="auth__logo">💬</span>Relay
        </div>
        <div>
          <h1 className="auth__headline">
            Chat with your team,
            <br />
            <span>in real time.</span>
          </h1>
          <p className="auth__sub">Channels, private chats, reactions and live typing, all in one place.</p>
        </div>
        <div className="auth__bubbles">
          <div className="auth__bubble">
            <span className="auth__mini avatar--pink">PR</span>Standup in 5? ☕
          </div>
          <div className="auth__bubble auth__bubble--mine">On my way! 🚀</div>
          <div className="auth__bubble">
            <span className="auth__mini avatar--green">RA</span>
            <span className="auth__dots">
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>
        <div className="auth__chips">
          <span>⚡ Real-time</span>
          <span>😊 Reactions</span>
          <span>🟢 Live presence</span>
        </div>
      </section>

      <section className="auth__panel">
        <div className="auth__card">
          <div className="auth__mobile-brand">
            <span className="auth__logo">💬</span>Relay
          </div>
          <h2 className="auth__title">{mode === 'signup' ? 'Create your account' : 'Welcome back 👋'}</h2>
          <p className="auth__lead">
            {mode === 'signup' ? 'Join the conversation in seconds ✨' : 'Log in to pick up where you left off.'}
          </p>

          <nav className="auth__tabs" aria-label="Log in or sign up">
            <Link to={`/login${keepNext}`} className={mode === 'login' ? 'is-on' : ''} replace>
              Log in
            </Link>
            <Link to={`/signup${keepNext}`} className={mode === 'signup' ? 'is-on' : ''} replace>
              Sign up
            </Link>
            <span className={`auth__tab-pill auth__tab-pill--${mode}`} aria-hidden="true" />
          </nav>

          <AuthForm key={mode} mode={mode} onSubmit={submit} demo={demo} />
        </div>
      </section>
    </main>
  );
}
