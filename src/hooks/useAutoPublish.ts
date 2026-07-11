import { useEffect, useRef } from 'react';
import { useSceneStore } from '@/store/useSceneStore';
import { publishScene } from '@/services/firebaseClient';
import { setLiveBroadcastUid } from '@/services/liveBroadcast';
import { applyingRemoteUpdate } from '@/services/syncGuard';
import { isFirebaseConfigured } from '@/config/appConfig';

const DEBOUNCE_MS = 800;

/**
 * Публикует изменения активной сцены (своей или чужой — если редактируем
 * как модератор) в Firebase, чтобы страница вывода (?mode=view&uid=...) и
 * другие редакторы (см. useRemoteSceneSync), открытые этим же uid, видели
 * изменения в реальном времени.
 *
 * uid здесь — это "чья сцена сейчас активна" (см. useSessionStore), а не
 * обязательно свой собственный Twitch ID.
 */
export function useAutoPublish(uid: string | null) {
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setLiveBroadcastUid(uid);
    if (!uid || !isFirebaseConfigured()) return;

    function publish() {
      const project = useSceneStore.getState().exportProject();
      publishScene(uid as string, project);
    }

    publish();

    const unsubscribe = useSceneStore.subscribe(() => {
      // Не публикуем обратно то, что только что применили из удалённого обновления.
      if (applyingRemoteUpdate) return;
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(publish, DEBOUNCE_MS);
    });

    return () => {
      unsubscribe();
      if (timer.current) window.clearTimeout(timer.current);
      setLiveBroadcastUid(null);
    };
  }, [uid]);
}
