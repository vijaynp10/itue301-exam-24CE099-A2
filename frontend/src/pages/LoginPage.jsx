import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Clock,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      const target =
        role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/my-appointments';
      navigate(target, { replace: true });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint =
        mode === 'login' ? `${API_URL}/api/v1/auth/login` : `${API_URL}/api/v1/auth/register`;

      const payload =
        mode === 'login' ? { email, password } : { name, email, phone, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Authentication failed. Please check your details.');
        return;
      }

      login({
        user: data.user,
        token: data.token,
        role: data.role || data.user?.role,
      });

      const resolvedRole = data.role || data.user?.role;
      const target =
        resolvedRole === 'doctor'
          ? '/doctor'
          : resolvedRole === 'admin'
          ? '/admin'
          : '/my-appointments';
      navigate(target, { replace: true });
    } catch {
      setError('Unable to reach server. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="auth-showcase">
        <div>
          <span className="auth-showcase-badge">
            <ShieldCheck size={15} />
            MediSlot Healthcare Platform
          </span>
          <h1>Modern Clinic Scheduling Without the Morning Rush.</h1>
          <p>
            Book conflict-free in-person or video consultations in seconds, track live queue
            updates, and manage clinic availability from one unified portal.
          </p>

          <ul className="feature-list">
            <li>
              <span className="feature-icon">
                <CalendarCheck size={16} />
              </span>
              Real-time slot clash protection across clinic specialists
            </li>
            <li>
              <span className="feature-icon">
                <Video size={16} />
              </span>
              Instant 20% discount automatically applied on video visits
            </li>
            <li>
              <span className="feature-icon">
                <Clock size={16} />
              </span>
              Live visit tracking from booked to consultation completed
            </li>
          </ul>
        </div>

        <div className="auth-trust-footer">
          <Lock size={15} />
          Protected with JWT authentication & encrypted credentials
        </div>
      </section>

      <section className="auth-form-pane">
        <div className="auth-form-heading">
          <h2>{mode === 'login' ? 'Sign in to your account' : 'Create a patient account'}</h2>
          <p>
            {mode === 'login'
              ? 'Access your appointments or doctor workspace.'
              : 'Register once to book and manage your clinic visits.'}
          </p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            <Lock size={15} />
            Login
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            <UserPlus size={15} />
            Register Patient
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <div className="input-wrap">
                  <User size={16} className="input-icon" />
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone (10 digits)</label>
                <div className="input-wrap">
                  <Phone size={16} className="input-icon" />
                  <input
                    id="phone"
                    type="tel"
                    pattern="\d{10}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <div className="input-wrap">
              <Mail size={16} className="input-icon" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <Lock size={16} className="input-icon" />
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                minLength={6}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={17} className="spin-icon" />
                Please wait...
              </>
            ) : (
              <>
                {mode === 'login' ? 'Sign In to MediSlot' : 'Create Patient Account'}
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}

export default LoginPage;
