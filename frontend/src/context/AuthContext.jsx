import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";
import { onIdTokenChanged, signOut } from "firebase/auth";
import { auth } from "../firebase";
import { setUserOnlineStatus } from "utils/firebaseChatHelper";
import { endSession, getSavedToken, hasSession, isTokenValidFor, saveToken, startSession } from "utils/loginSession";

const RENEW_BEFORE = 5 * 60 * 1000;

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const apiUrl = process.env.REACT_APP_API_URL;
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(getSavedToken);
  const loggedIn = Boolean(token);

  const clearLogin = useCallback(() => {
    endSession();
    setUser(null);
    setToken(null);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    clearLogin();
    signOut(auth).catch((err) => console.error("Logout failed:", err));
  }, [clearLogin]);

  // Returns false when the profile could not be loaded
  const fetchProfile = useCallback(async () => {
    const load = () =>
      axios.get(`${apiUrl}auth/me`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
    try {
      const res = await load().catch(async (err) => {
        if (err.response?.status !== 401) throw err;
        await auth.authStateReady();
        if (!auth.currentUser) throw err;
        saveToken(await auth.currentUser.getIdToken(true));
        return load();
      });
      if (hasSession()) setUser(res.data);
      return true;
    } catch (err) {
      console.error("Profile fetch failed:", err);
      if ([401, 403, 404].includes(err.response?.status)) logout();
      return false;
    }
  }, [apiUrl, logout]);

  useEffect(() => {
    if (!hasSession()) logout();

    return onIdTokenChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) return clearLogin();
      if (!hasSession()) return;
      try {
        const freshToken = await firebaseUser.getIdToken();
        if (!hasSession()) return;
        saveToken(freshToken);
        setToken(freshToken);
      } catch (err) {
        console.error("Could not renew login:", err);
        setLoading(false);
      }
    });
  }, [clearLogin, logout]);

  // Firebase logins last one hour, so renew them early
  useEffect(() => {
    const renew = () => {
      if (!auth.currentUser || !hasSession() || isTokenValidFor(RENEW_BEFORE)) return;
      auth.currentUser.getIdToken(true).catch((err) => console.error("Could not renew login:", err));
    };
    const interval = setInterval(renew, 60000);
    document.addEventListener("visibilitychange", renew);
    window.addEventListener("online", renew);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", renew);
      window.removeEventListener("online", renew);
    };
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    let timer;
    let stopped = false;
    let tries = 0;

    const load = async () => {
      const loaded = await fetchProfile();
      if (stopped) return;
      tries += 1;
      if (loaded || tries >= 3) setLoading(false);
      if (!loaded) timer = setTimeout(load, tries < 3 ? 2000 : 5000);
    };
    load();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [loggedIn, fetchProfile]);

  useEffect(() => {
    if (!user?._id) return;

    setUserOnlineStatus(user._id);

    const interval = setInterval(() => {
      setUserOnlineStatus(user._id);
    }, 30000);

    return () => clearInterval(interval);
  }, [user?._id]);

  useEffect(() => {
    if (!user?._id) return;

    const handleVisibility = () => {
      setUserOnlineStatus(user._id);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("beforeunload", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("beforeunload", handleVisibility);
    };
  }, [user?._id]);



  const login = async (idToken, remember = false) => {
    try {
      const res = await axios.post(`${apiUrl}auth/login`, { idToken });

          if (res.data?.emailVerified === false) {
      return { emailVerified: false, message: res.data.message };
    }

        if (res.data?.inactive) {
      return { inactive: true, message: res.data.message };
    }

      if (res.data?.user) {
        startSession(remember);
        saveToken(idToken);
        setUser(res.data.user);
        setToken(idToken);
        setUserOnlineStatus(res.data.user._id);
      }

      return res.data;
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data || {};
      const message = data.message || "Login failed. Please try again.";

      if (status === 400 && message === "Email already exists") {
        return { error: true, message: "Email already exists" };
      }

      if (status === 403 && data.inactive) {
        return { inactive: true, message: data.message };
      }

      if (status === 401) {
        return { error: true, message: "Invalid or expired token" };
      }

      if (status === 403 && data.emailVerified === false) {
        return { emailVerified: false, message: data.message };
      }

      return { error: true, message };
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading, fetchProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
