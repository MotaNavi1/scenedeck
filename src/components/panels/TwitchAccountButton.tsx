import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Twitch, LogOut, Link as LinkIcon, Users } from 'lucide-react';
import { useTwitchAuth } from '@/hooks/useTwitchAuth';
import { buildViewUrl } from '@/services/twitchAuth';
import { useToastStore } from '@/store/useToastStore';
import { useSessionStore } from '@/store/useSessionStore';
import { isFirebaseConfigured } from '@/config/appConfig';
import { AccessModal } from '@/components/ui/AccessModal';

export function TwitchAccountButton() {
  const { user, login, logout, configured } = useTwitchAuth();
  const [open, setOpen] = useState(false);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const push = useToastStore((s) => s.push);
  const activeUid = useSessionStore((s) => s.activeUid);
  const activeLabel = useSessionStore((s) => s.activeLabel);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, []);

  if (!configured) {
    return (
      <div className="status-pill" title="Заполните TWITCH_CLIENT_ID в src/config/appConfig.ts, чтобы включить вход">
        <Twitch size={13} />
        Twitch не настроен
      </div>
    );
  }

  if (!user) {
    return (
      <button className="btn" onClick={login}>
        <Twitch size={15} />
        Войти через Twitch
      </button>
    );
  }

  // Ссылка для OBS всегда должна вести на ту сцену, которую пользователь
  // сейчас реально редактирует (свою или чужую — как модератор).
  const sceneUidForLink = activeUid || user.id;

  function copyLink() {
    const url = buildViewUrl(sceneUidForLink);
    navigator.clipboard.writeText(url).then(
      () => push('Ссылка для OBS скопирована в буфер обмена', 'success'),
      () => push('Не удалось скопировать — скопируйте ссылку вручную', 'error')
    );
    setOpen(false);
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="status-pill" onClick={() => setOpen((v) => !v)} style={{ cursor: 'pointer' }}>
        <img src={user.avatarUrl} alt="" style={{ width: 16, height: 16, borderRadius: '50%' }} />
        {activeLabel ? `Модерируете: ${activeLabel}` : user.displayName}
      </button>
      {open && (
        <motion.div
          className="menu"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ top: 40, left: 0, minWidth: 270 }}
        >
          <div
            className="menu-item"
            onClick={() => {
              setAccessModalOpen(true);
              setOpen(false);
            }}
          >
            <Users size={14} /> Доступ к панели / модераторы
          </div>
          <div className="menu-item" onClick={copyLink}>
            <LinkIcon size={14} /> Скопировать ссылку для OBS
          </div>
          {!isFirebaseConfigured() && (
            <div style={{ padding: '6px 10px', fontSize: 11.5, color: 'var(--text-faint)' }}>
              Firebase не настроен — ссылка сработает только в браузере на этом же компьютере.
              См. README, раздел про синхронизацию с OBS.
            </div>
          )}
          <div className="menu-separator" />
          <div
            className="menu-item danger"
            onClick={() => {
              logout();
              setOpen(false);
            }}
          >
            <LogOut size={14} /> Выйти
          </div>
        </motion.div>
      )}
      {accessModalOpen && <AccessModal onClose={() => setAccessModalOpen(false)} />}
    </div>
  );
}
