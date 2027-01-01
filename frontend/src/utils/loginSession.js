const TOKEN = "token";
const REMEMBER = "rememberMe";
const COOKIE = "loginSession";

const setCookie = (value, extra = "") => {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${value}; path=/; SameSite=Lax${secure}${extra}`;
};

// Without Remember me, a cookie ends the login when the browser closes
export const startSession = (remember) => {
  setCookie("1");
  if (remember) localStorage.setItem(REMEMBER, "1");
  else localStorage.removeItem(REMEMBER);
};

export const endSession = () => {
  setCookie("", "; Max-Age=0");
  localStorage.removeItem(REMEMBER);
  localStorage.removeItem(TOKEN);
};

export const hasSession = () =>
  localStorage.getItem(REMEMBER) === "1" || document.cookie.split("; ").includes(`${COOKIE}=1`);

const getExpiry = (token) => {
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp * 1000;
  } catch {
    return 0;
  }
};

export const isTokenValidFor = (ms) => getExpiry(localStorage.getItem(TOKEN)) - Date.now() > ms;

export const getSavedToken = () => (hasSession() && isTokenValidFor(0) ? localStorage.getItem(TOKEN) : null);

export const saveToken = (token) => localStorage.setItem(TOKEN, token);
