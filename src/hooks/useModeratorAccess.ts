import { useEffect, useState } from 'react';
import { subscribeToModeratorAccess, type ModeratorAccessEntry } from '@/services/firebaseClient';
import { isFirebaseConfigured } from '@/config/appConfig';

/** Список панелей стримеров, к которым у текущего пользователя (по его Twitch-нику) есть доступ как у модератора. */
export function useModeratorAccess(myLogin: string | null) {
  const [access, setAccess] = useState<ModeratorAccessEntry[]>([]);

  useEffect(() => {
    if (!myLogin || !isFirebaseConfigured()) return;
    return subscribeToModeratorAccess(myLogin, setAccess);
  }, [myLogin]);

  return access;
}
