import { publishLivePositions, type LivePositionPatch } from './firebaseClient';
import { isFirebaseConfigured } from '@/config/appConfig';

const THROTTLE_MS = 70;

let currentUid: string | null = null;
const lastSentAt: Record<string, number> = {};
const pending: Record<string, LivePositionPatch> = {};
let flushTimer: number | null = null;

/** Вызывается один раз при входе/выходе через Twitch, чтобы сервис знал, куда публиковать. */
export function setLiveBroadcastUid(uid: string | null) {
  currentUid = uid;
}

/**
 * Throttled-отправка координат объекта в реальном времени (во время
 * перетаскивания/ресайза/поворота), чтобы движение в OBS было плавным.
 * Батчит несколько вызовов за короткий промежуток в один запрос к Firebase.
 */
export function broadcastLivePosition(id: string, patch: LivePositionPatch) {
  if (!currentUid || !isFirebaseConfigured()) return;

  pending[id] = patch;
  const now = Date.now();
  const last = lastSentAt[id] || 0;

  if (now - last >= THROTTLE_MS) {
    flushNow();
  } else if (!flushTimer) {
    flushTimer = window.setTimeout(flushNow, THROTTLE_MS);
  }
}

/**
 * Немедленная отправка (в обход троттлинга) — используется в двух ключевых
 * моментах жеста: в самом начале (чтобы сразу "поправить" возможное устаревшее
 * положение на стороне OBS) и в самом конце, при отпускании мыши (чтобы
 * точная финальная позиция гарантированно долетела, а не осталась "зависшей"
 * на последнем промежуточном значении). Без этого движение в OBS либо
 * "застревало" на неточной точке, либо казалось рывком при быстрой смене места.
 */
export function broadcastLivePositionImmediate(id: string, patch: LivePositionPatch) {
  if (!currentUid || !isFirebaseConfigured()) return;
  pending[id] = patch;
  flushNow();
}

function flushNow() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!currentUid || Object.keys(pending).length === 0) return;
  const batch = { ...pending };
  for (const id of Object.keys(batch)) {
    delete pending[id];
    lastSentAt[id] = Date.now();
  }
  publishLivePositions(currentUid, batch);
}
