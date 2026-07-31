const tokenKey = "safeasset.token";

export function getStoredToken() {
  return window.localStorage.getItem(tokenKey);
}

export function setStoredToken(token) {
  if (!token) {
    window.localStorage.removeItem(tokenKey);
    return;
  }

  window.localStorage.setItem(tokenKey, token);
}
