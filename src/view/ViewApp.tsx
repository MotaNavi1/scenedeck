import { useEffect, useState } from 'react';
import type { ProjectFile, SceneObject, SoundClip } from '@/types';
import { ViewObject } from './ViewObject';
import { SoundPlayer } from '@/components/audio/SoundPlayer';
import { subscribeToScene, subscribeToLivePositions, type LivePositionPatch } from '@/services/firebaseClient';
import { isFirebaseConfigured } from '@/config/appConfig';

const STORAGE_KEY = 'scenedeck.project.v1';

/**
 * Отдельная "выходная" страница для OBS Browser Source.
 * Открывается по адресу вида: ваш-сайт/?mode=view&uid=ВАШ_TWITCH_ID
 *
 * — Фон полностью прозрачный (важно поставить галочку "Make source visible
 *   when not showing"/фон в свойствах Browser Source в OBS, а также саму
 *   прозрачность CSS ниже, которая уже включена по умолчанию).
 * — Никакого интерфейса редактора: только объекты сцены и звук.
 * — Если указан uid и настроен Firebase — данные приходят в реальном времени
 *   из облака, независимо от того, на каком компьютере открыт редактор.
 * — Позиции во время перетаскивания приходят через отдельный лёгкий канал
 *   (live), поэтому движение объектов здесь плавное, а не "прыжком" к
 *   финальной точке — см. src/services/liveBroadcast.ts.
 * — Если uid не указан (или Firebase не настроен), страница пытается читать
 *   сцену из localStorage — это сработает только если редактор и OBS
 *   используют один и тот же браузерный профиль на одном компьютере.
 */
export function ViewApp() {
  const [objects, setObjects] = useState<SceneObject[]>([]);
  const [sounds, setSounds] = useState<SoundClip[]>([]);
  const [liveById, setLiveById] = useState<Record<string, LivePositionPatch>>({});

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const uid = params.get('uid');

    if (uid && isFirebaseConfigured()) {
      const unsubscribeScene = subscribeToScene(uid, (project) => {
        if (project) {
          setObjects(project.objects || []);
          setSounds(project.sounds || []);
        }
      });
      const unsubscribeLive = subscribeToLivePositions(uid, (positions) => {
        setLiveById(positions || {});
      });
      return () => {
        unsubscribeScene();
        unsubscribeLive();
      };
    }

    // Резервный вариант без Firebase: локальное хранилище + отслеживание
    // изменений между вкладками одного браузера. Live-координаты в этом
    // режиме не нужны — редактор и вывод в одной вкладке браузера уже
    // получают обновления мгновенно через localStorage/интервал.
    function loadLocal() {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      try {
        const project: ProjectFile = JSON.parse(raw);
        setObjects(project.objects || []);
        setSounds(project.sounds || []);
      } catch {
        // игнорируем повреждённые данные
      }
    }
    loadLocal();
    window.addEventListener('storage', loadLocal);
    const interval = setInterval(loadLocal, 500);
    return () => {
      window.removeEventListener('storage', loadLocal);
      clearInterval(interval);
    };
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'transparent',
        overflow: 'hidden',
      }}
    >
      {objects
        .filter((o) => o.visible)
        .sort((a, b) => a.layer - b.layer)
        .map((o) => (
          <ViewObject key={o.id} object={o} live={liveById[o.id]} />
        ))}
      <SoundPlayer sounds={sounds} />
    </div>
  );
}
