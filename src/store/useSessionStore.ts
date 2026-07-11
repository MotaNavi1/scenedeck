import { create } from 'zustand';

interface SessionState {
  /** UID владельца сцены, которую сейчас редактируем (может отличаться от собственного UID, если работаем как модератор). */
  activeUid: string | null;
  /** Человекочитаемая подпись текущего режима — для отображения в шапке. */
  activeLabel: string | null;
  setActiveScene: (uid: string | null, label: string | null) => void;
}

/**
 * Отдельный (от useSceneStore) стор для отслеживания того, чью именно сцену
 * мы сейчас редактируем. По умолчанию — свою собственную (activeUid = свой
 * Twitch ID). Если пользователь выбирает "работать как модератор" для
 * какого-то стримера — activeUid переключается на UID этого стримера, и все
 * публикации/подписки Firebase начинают идти по его пути вместо своего.
 */
export const useSessionStore = create<SessionState>((set) => ({
  activeUid: null,
  activeLabel: null,
  setActiveScene: (uid, label) => set({ activeUid: uid, activeLabel: label }),
}));
