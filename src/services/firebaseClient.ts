import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getDatabase, ref, set, update, onValue, off, type Database } from 'firebase/database';
import { FIREBASE_CONFIG, isFirebaseConfigured } from '@/config/appConfig';
import type { ProjectFile } from '@/types';

let app: FirebaseApp | null = null;
let db: Database | null = null;

function ensureInit() {
  if (!isFirebaseConfigured()) return null;
  if (!app) {
    app = initializeApp(FIREBASE_CONFIG);
    db = getDatabase(app);
  }
  return db;
}

/** Путь в базе, по которому хранится сцена конкретного пользователя (по его Twitch ID). */
function scenePath(uid: string) {
  return `scenes/${uid}`;
}

/** Путь для лёгких, часто обновляемых координат (без изображений/видео внутри). */
function livePath(uid: string) {
  return `live/${uid}`;
}

/**
 * Публикует текущее состояние сцены в Firebase, чтобы страница вывода (OBS)
 * могла получить его в реальном времени, даже если она открыта в другом
 * браузере/на другом компьютере.
 *
 * ВАЖНО: этот вызов может быть "тяжёлым", так как объекты содержат полные
 * данные картинок/видео (base64). Поэтому он вызывается только при значимых
 * изменениях (добавление/удаление объекта, окончание перетаскивания и т.д.),
 * а НЕ на каждый кадр во время перетаскивания — для этого есть publishLivePositions.
 */
export async function publishScene(uid: string, project: ProjectFile): Promise<boolean> {
  const database = ensureInit();
  if (!database) return false;
  try {
    await set(ref(database, scenePath(uid)), project);
    return true;
  } catch (e) {
    console.error('Не удалось опубликовать сцену в Firebase', e);
    return false;
  }
}

/**
 * Публикует лёгкий патч координат объектов (x/y/width/height/rotation, без
 * содержимого файлов) — вызывается часто (throttled) во время перетаскивания,
 * ресайза или поворота, чтобы движение в OBS было плавным, а не "прыжком"
 * к финальной точке. Использует update() — перезаписывает только переданные
 * ключи, не весь узел.
 */
export async function publishLivePositions(
  uid: string,
  patch: Record<string, { x: number; y: number; width: number; height: number; rotation: number }>
): Promise<void> {
  const database = ensureInit();
  if (!database) return;
  try {
    await update(ref(database, livePath(uid)), patch);
  } catch (e) {
    console.error('Не удалось отправить live-координаты в Firebase', e);
  }
}

/**
 * Подписывается на изменения сцены пользователя в реальном времени.
 * Возвращает функцию отписки.
 */
export function subscribeToScene(uid: string, callback: (project: ProjectFile | null) => void): () => void {
  const database = ensureInit();
  if (!database) {
    callback(null);
    return () => {};
  }
  const sceneRef = ref(database, scenePath(uid));
  onValue(sceneRef, (snapshot) => {
    callback(snapshot.exists() ? (snapshot.val() as ProjectFile) : null);
  });
  return () => off(sceneRef);
}

export interface LivePositionPatch {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

/** Подписывается на лёгкий канал координат (см. publishLivePositions). */
export function subscribeToLivePositions(
  uid: string,
  callback: (positions: Record<string, LivePositionPatch>) => void
): () => void {
  const database = ensureInit();
  if (!database) return () => {};
  const liveRef = ref(database, livePath(uid));
  onValue(liveRef, (snapshot) => {
    callback(snapshot.exists() ? (snapshot.val() as Record<string, LivePositionPatch>) : {});
  });
  return () => off(liveRef);
}

// ---------------------------------------------------------------------------
// Модераторский доступ: стример вписывает Twitch-ник человека, которому
// доверяет управление панелью. Хранится в двух местах одновременно:
//  - moderators/{streamerUid}/{loginLower}       — список модераторов стримера
//  - moderatorAccess/{loginLower}/{streamerUid}  — обратный индекс: по какому
//    нику модератора можно найти, к чьим панелям у него есть доступ (иначе
//    Realtime Database не даёт искать "кто добавил меня" без полного скана).
// ---------------------------------------------------------------------------

export interface ModeratorEntry {
  loginLower: string;
  addedAt: number;
}

export interface ModeratorAccessEntry {
  streamerUid: string;
  streamerLogin: string;
  addedAt: number;
}

function normalizeLogin(login: string): string {
  return login.trim().toLowerCase().replace(/^@/, '');
}

/** Стример добавляет модератора по его Twitch-нику. */
export async function addModerator(streamerUid: string, streamerLogin: string, moderatorLogin: string): Promise<void> {
  const database = ensureInit();
  if (!database) return;
  const loginLower = normalizeLogin(moderatorLogin);
  const addedAt = Date.now();
  await update(ref(database), {
    [`moderators/${streamerUid}/${loginLower}`]: { loginLower, addedAt },
    [`moderatorAccess/${loginLower}/${streamerUid}`]: { streamerUid, streamerLogin, addedAt },
  });
}

/** Стример убирает модератора. */
export async function removeModerator(streamerUid: string, moderatorLogin: string): Promise<void> {
  const database = ensureInit();
  if (!database) return;
  const loginLower = normalizeLogin(moderatorLogin);
  await update(ref(database), {
    [`moderators/${streamerUid}/${loginLower}`]: null,
    [`moderatorAccess/${loginLower}/${streamerUid}`]: null,
  });
}

/** Подписка на список модераторов конкретного стримера (для его собственной панели). */
export function subscribeToModerators(streamerUid: string, callback: (entries: ModeratorEntry[]) => void): () => void {
  const database = ensureInit();
  if (!database) {
    callback([]);
    return () => {};
  }
  const modRef = ref(database, `moderators/${streamerUid}`);
  onValue(modRef, (snapshot) => {
    if (!snapshot.exists()) return callback([]);
    const val = snapshot.val() as Record<string, ModeratorEntry>;
    callback(Object.values(val));
  });
  return () => off(modRef);
}

/** Подписка на список стримеров, к чьим панелям у ТЕКУЩЕГО пользователя (по его нику) есть доступ. */
export function subscribeToModeratorAccess(
  myLogin: string,
  callback: (entries: ModeratorAccessEntry[]) => void
): () => void {
  const database = ensureInit();
  if (!database) {
    callback([]);
    return () => {};
  }
  const loginLower = normalizeLogin(myLogin);
  const accessRef = ref(database, `moderatorAccess/${loginLower}`);
  onValue(accessRef, (snapshot) => {
    if (!snapshot.exists()) return callback([]);
    const val = snapshot.val() as Record<string, ModeratorAccessEntry>;
    callback(Object.values(val));
  });
  return () => off(accessRef);
}

