import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarPlus,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);
  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  const homePath = !token
    ? '/'
    : role === 'doctor'
    ? '/doctor'
    : role === 'admin'
    ? '/admin'
    : '/my-appointments';

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={homePath} className="brand" onClick={closeMenu}>
          <span className="brand-mark">
            <Stethoscope size={20} />
          </span>
          <span className="brand-text">
            <span className="brand-title">MediSlot</span>
            <span className="brand-tag">Clinic Platform</span>
          </span>
        </Link>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {!token && (
            <Link to="/" className={isActive('/')} onClick={closeMenu}>
              <LogIn size={16} />
              Login / Register
            </Link>
          )}

          {token && role === 'patient' && (
            <>
              <Link to="/book" className={isActive('/book')} onClick={closeMenu}>
                <CalendarPlus size={16} />
                Book Appointment
              </Link>
              <Link
                to="/my-appointments"
                className={isActive('/my-appointments')}
                onClick={closeMenu}
              >
                <CalendarCheck size={16} />
                My Appointments
              </Link>
            </>
          )}

          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')} onClick={closeMenu}>
              <Stethoscope size={16} />
              Doctor Panel
            </Link>
          )}

          {token && role === 'admin' && (
            <Link to="/admin" className={isActive('/admin')} onClick={closeMenu}>
              <ShieldCheck size={16} />
              Admin Panel
            </Link>
          )}

          {token && (
            <>
              <span className="nav-divider" />
              <div className="nav-user">
                <div className="user-chip">
                  <span className="user-avatar">{initials}</span>
                  <span className="user-chip-name">{user?.name || 'User'}</span>
                  <span className="role-pill">{role}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-outline btn-sm"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default NavBar;
