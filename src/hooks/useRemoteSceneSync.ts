import { useEffect, useRef } from 'react';
import { useSceneStore } from '@/store/useSceneStore';
import { subscribeToScene } from '@/services/firebaseClient';
import { withRemoteUpdate } from '@/services/syncGuard';
import { isFirebaseConfigured } from '@/config/appConfig';

/**
 * Подписывается на изменения активной сцены в Firebase и применяет их к
 * локальному состоянию редактора — это то, что позволяет стримеру и
 * модератору видеть правки друг друга в реальном времени, а не только
 * в конечном выводе для OBS.
 *
 * Используется "мягкое" применение (applyRemoteProject), которое не
 * трогает выделение и историю Undo/Redo — иначе рамка выделения слетала
 * бы примерно раз в секунду каждый раз, когда собственные же изменения
 * "эхом" возвращались обратно из Firebase (именно так и было раньше).
 *
 * Ограничение: если пользователь в момент получения обновления активно
 * что-то перетаскивает, локальный store всё равно будет заменён — в редких
 * случаях это может визуально "дёрнуть" перетаскиваемый объект. Для
 * личного/небольшого командного использования это приемлемый компромисс.
 */
export function useRemoteSceneSync(uid: string | null) {
  const isFirstSnapshot = useRef(true);

  useEffect(() => {
    isFirstSnapshot.current = true;
    if (!uid || !isFirebaseConfigured()) return;

    const unsubscribe = subscribeToScene(uid, (project) => {
      if (!project) return;
      withRemoteUpdate(() => {
        useSceneStore.getState().applyRemoteProject(project);
      });
      isFirstSnapshot.current = false;
    });

    return unsubscribe;
  }, [uid]);
}
