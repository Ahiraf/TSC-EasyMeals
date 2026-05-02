export type AppRole = 'student' | 'faculty' | 'admin';

export interface LocalUser {
  id: string;
  name: string;
  email: string;
  university: string;
  role: AppRole;
  department?: string;
}

const USER_KEY = 'easymeals-current-user';
const TOKEN_KEY = 'easymeals-auth-token';
export const AUTH_CHANGE_EVENT = 'easymeals-auth-change';

const emitAuthChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
};

export const setLocalUser = (user: LocalUser, token?: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
    emitAuthChange();
  }
};

export const getLocalUser = (): LocalUser | null => {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LocalUser;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

export const clearLocalUser = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    emitAuthChange();
  }
};

export const getAuthToken = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
};

export const isAdminUser = () => {
  const user = getLocalUser();
  return user?.role === 'admin';
};
