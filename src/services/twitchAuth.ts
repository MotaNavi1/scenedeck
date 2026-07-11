import { TWITCH_CLIENT_ID, TWITCH_REDIRECT_URI } from '@/config/appConfig';

const STORAGE_KEY = 'scenedeck.twitchUser';

export interface TwitchUser {
  id: string;
  login: string;
  displayName: string;
  avatarUrl: string;
}

/** Формирует ссылку на страницу авторизации Twitch (Implicit Grant Flow). */
export function getTwitchLoginUrl(): string {
  const params = new URLSearchParams({
    client_id: TWITCH_CLIENT_ID,
    redirect_uri: TWITCH_REDIRECT_URI,
    response_type: 'token',
    scope: '',
  });
  return `https://id.twitch.tv/oauth2/authorize?${params.toString()}`;
}

/**
 * После редиректа обратно с Twitch access_token приходит в хэше адреса
 * (#access_token=...&...). Эта функция вытаскивает его оттуда.
 */
export function extractTokenFromLocationHash(): string | null {
  if (!window.location.hash) return null;
  const params = new URLSearchParams(window.location.hash.replace('#', ''));
  return params.get('access_token');
}

/** Запрашивает у Twitch Helix API данные текущего пользователя по access_token. */
export async function fetchTwitchUser(accessToken: string): Promise<TwitchUser | null> {
  try {
    const res = await fetch('https://api.twitch.tv/helix/users', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Client-Id': TWITCH_CLIENT_ID,
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const u = data.data?.[0];
    if (!u) return null;
    return {
      id: u.id,
      login: u.login,
      displayName: u.display_name,
      avatarUrl: u.profile_image_url,
    };
  } catch (e) {
    console.error('Не удалось получить данные пользователя Twitch', e);
    return null;
  }
}

export function saveTwitchUser(user: TwitchUser) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export function loadTwitchUser(): TwitchUser | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as TwitchUser;
  } catch {
    return null;
  }
}

export function clearTwitchUser() {
  localStorage.removeItem(STORAGE_KEY);
}

/** Строит персональную ссылку для Browser Source в OBS на основе Twitch ID пользователя. */
export function buildViewUrl(uid: string): string {
  const base = window.location.origin + import.meta.env.BASE_URL;
  return `${base}?mode=view&uid=${uid}`;
}
