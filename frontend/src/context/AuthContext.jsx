import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'medislot_auth';

const getInitialAuth = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.token) {
        return {
          user: parsed.user || null,
          token: parsed.token,
          role: parsed.role || parsed.user?.role || null,
        };
      }
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return { user: null, token: null, role: null };
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getInitialAuth);

  const login = ({ user, token, role }) => {
    const nextAuth = {
      user: user || null,
      token,
      role: role || user?.role || null,
    };
    setAuth(nextAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
  };

  const logout = () => {
    setAuth({ user: null, token: null, role: null });
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
