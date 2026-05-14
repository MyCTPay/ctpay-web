import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [pendingUser, setPendingUser] = useState(null);

  const signIn = (userData) => {
    if (userData.verified) {
      setUser(userData);
      setPendingUser(null);
    } else {
      setPendingUser(userData);
    }
  };

  const verifyComplete = () => {
    if (pendingUser) {
      setUser({ ...pendingUser, verified: true });
      setPendingUser(null);
    }
  };

  const signOut = () => {
    setUser(null);
    setPendingUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, pendingUser, signIn, verifyComplete, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
