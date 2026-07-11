import { useCallback, useEffect, useState } from 'react';
import {
  type TwitchUser,
  loadTwitchUser,
  saveTwitchUser,
  clearTwitchUser,
  extractTokenFromLocationHash,
  fetchTwitchUser,
  getTwitchLoginUrl,
} from '@/services/twitchAuth';
import { isTwitchConfigured } from '@/config/appConfig';

export function useTwitchAuth() {
  const [user, setUser] = useState<TwitchUser | null>(() => loadTwitchUser());
  const [loading, setLoading] = useState(false);

  // Обрабатываем возврат с Twitch после успешного логина (токен в хэше адреса)
  useEffect(() => {
    const token = extractTokenFromLocationHash();
    if (!token) return;

    setLoading(true);
    fetchTwitchUser(token).then((fetched) => {
      if (fetched) {
        saveTwitchUser(fetched);
        setUser(fetched);
      }
      // Убираем токен из адресной строки, чтобы он не "светился" в истории браузера
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setLoading(false);
    });
  }, []);

  const login = useCallback(() => {
    window.location.href = getTwitchLoginUrl();
  }, []);

  const logout = useCallback(() => {
    clearTwitchUser();
    setUser(null);
  }, []);

  return { user, loading, login, logout, configured: isTwitchConfigured() };
}
