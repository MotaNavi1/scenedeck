import { useEffect, useState, useCallback } from 'react';
import {
  addModerator as addModeratorApi,
  removeModerator as removeModeratorApi,
  subscribeToModerators,
  type ModeratorEntry,
} from '@/services/firebaseClient';
import { isFirebaseConfigured } from '@/config/appConfig';

/** Управление списком модераторов текущего стримера (людей, которым он дал доступ к своей панели). */
export function useModerators(streamerUid: string | null, streamerLogin: string | null) {
  const [moderators, setModerators] = useState<ModeratorEntry[]>([]);

  useEffect(() => {
    if (!streamerUid || !isFirebaseConfigured()) return;
    return subscribeToModerators(streamerUid, setModerators);
  }, [streamerUid]);

  const addModerator = useCallback(
    async (login: string) => {
      if (!streamerUid || !streamerLogin) return;
      await addModeratorApi(streamerUid, streamerLogin, login);
    },
    [streamerUid, streamerLogin]
  );

  const removeModerator = useCallback(
    async (login: string) => {
      if (!streamerUid) return;
      await removeModeratorApi(streamerUid, login);
    },
    [streamerUid]
  );

  return { moderators, addModerator, removeModerator, configured: isFirebaseConfigured() };
}
