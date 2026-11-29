// localStorage can throw (private mode, blocked storage), so every access is guarded.
function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Not fatal: the app still works for this tab.
  }
}

export const storage = {
  getToken: () => read('relay.token'),
  setToken: (token) => write('relay.token', token),
  getTheme: () => read('relay.theme'),
  setTheme: (theme) => write('relay.theme', theme),
};
