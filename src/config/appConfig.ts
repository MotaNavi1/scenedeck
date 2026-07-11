/**
 * ВАЖНО: заполните эти значения своими данными перед публикацией,
 * иначе вход через Twitch и синхронизация с OBS работать не будут.
 * Подробная инструкция — в README.md, раздел "Twitch-аккаунт и синхронизация с OBS".
 */

// Конфигурация вашего Firebase-проекта (Project settings → General → Your apps → SDK setup).
// Это НЕ секретные данные — Firebase Web Config всегда открыт на клиенте,
// безопасность обеспечивается правилами доступа (Realtime Database Rules), а не секретностью ключей.
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyA8D4EFwgw4LkSh8IHFXzoOWkHUeF68mww',
  authDomain: 'scenedeck-7d8e3.firebaseapp.com',
  databaseURL: 'https://scenedeck-7d8e3-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'scenedeck-7d8e3',
  storageBucket: 'scenedeck-7d8e3.firebasestorage.app',
  messagingSenderId: '832648198323',
  appId: '1:832648198323:web:c10a79073f7899155b18c6',
};

// Client ID вашего приложения из Twitch Developer Console (dev.twitch.tv/console/apps).
export const TWITCH_CLIENT_ID = 'xsjbveumb2qprxsf8orgwjgejf6n04';

// Должен ТОЧНО совпадать с адресом, который вы укажете в настройках приложения на Twitch
// (OAuth Redirect URLs), включая протокол и слэш в конце.
// Пример для GitHub Pages: https://ваш-логин.github.io/scenedeck/
export const TWITCH_REDIRECT_URI = window.location.origin + import.meta.env.BASE_URL;

export const isFirebaseConfigured = () =>
  !FIREBASE_CONFIG.apiKey.startsWith('ВСТАВЬТЕ') && !!FIREBASE_CONFIG.databaseURL;

export const isTwitchConfigured = () => !TWITCH_CLIENT_ID.startsWith('ВСТАВЬТЕ');
