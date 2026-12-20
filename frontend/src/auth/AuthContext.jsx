import { useEffect, useMemo, useState } from "react";
import {
  getCurrentAccount,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
  updateAccountProfile,
} from "../services/api";

import { AuthContext } from "./context";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getCurrentAccount()
      .then((data) => { if (active) setUser(data.user); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function signIn(credentials) {
    const data = await apiLogin(credentials);
    setUser(data.user);
    return data.user;
  }

  async function signUp(credentials) {
    const data = await apiRegister(credentials);
    setUser(data.user);
    return data.user;
  }

  async function signOut() {
    try {
      await apiLogout();
    } finally {
      setUser(null);
    }
  }

  async function updateProfile(profile) {
    const data = await updateAccountProfile(profile);
    setUser(data.user);
    return data.user;
  }

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut, updateProfile }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
