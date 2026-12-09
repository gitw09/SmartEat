import { STORAGE_KEYS } from './constants';
import { getJson, removeStorage, setJson } from './storage';
import { uid } from './utils';

export function getCurrentUser() {
  return getJson(STORAGE_KEYS.SESSION, null);
}

export function isLoggedIn() {
  return !!getCurrentUser();
}

export function loginLocal(nickname, avatar = '') {
  const name = (nickname || '').trim();
  const user = {
    id: uid('user'),
    nickname: name || '本地用户',
    avatar,
    source: 'local',
    createdAt: new Date().toISOString()
  };
  setJson(STORAGE_KEYS.SESSION, user);
  return user;
}

export function logout() {
  removeStorage(STORAGE_KEYS.SESSION);
}
