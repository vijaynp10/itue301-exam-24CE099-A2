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
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^\d{10}$/;

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      const target =
        role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/my-appointments';
      navigate(target, { replace: true });
    }
  }, [token, role, navigate]);

  const validateAuthForm = () => {
    const errors = {};

    if (mode === 'register') {
      if (name.trim().length < 2) {
        errors.name = 'Full name must be at least 2 characters.';
      }
      if (!PHONE_REGEX.test(phone.trim())) {
        errors.phone = 'Phone number must be exactly 10 digits.';
      }
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateAuthForm()) {
      return;
    }

    setLoading(true);

    try {
      const endpoint =
        mode === 'login' ? `${API_URL}/api/v1/auth/login` : `${API_URL}/api/v1/auth/register`;

      const payload =
        mode === 'login'
          ? { email: email.trim(), password }
          : { name: name.trim(), email: email.trim(), phone: phone.trim(), password };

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
              setFieldErrors({});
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
              setFieldErrors({});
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

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <div className="input-wrap">
                  <User size={16} className="input-icon" />
                  <input
                    id="name"
                    type="text"
                    className={fieldErrors.name ? 'input-error' : ''}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearFieldError('name');
                    }}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone (10 digits)</label>
                <div className="input-wrap">
                  <Phone size={16} className="input-icon" />
                  <input
                    id="phone"
                    type="tel"
                    maxLength={10}
                    className={fieldErrors.phone ? 'input-error' : ''}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value.replace(/\D/g, ''));
                      clearFieldError('phone');
                    }}
                    placeholder="9876543210"
                    required
                  />
                </div>
                {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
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
                className={fieldErrors.email ? 'input-error' : ''}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="name@example.com"
                required
              />
            </div>
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <Lock size={16} className="input-icon" />
              <input
                id="password"
                type="password"
                className={fieldErrors.password ? 'input-error' : ''}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                placeholder="Minimum 6 characters"
                minLength={6}
                required
              />
            </div>
            {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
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
