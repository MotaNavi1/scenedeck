import { useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, X, Users, ArrowRightLeft, Check } from 'lucide-react';
import { useTwitchAuth } from '@/hooks/useTwitchAuth';
import { useModerators } from '@/hooks/useModerators';
import { useModeratorAccess } from '@/hooks/useModeratorAccess';
import { useSessionStore } from '@/store/useSessionStore';
import { useToastStore } from '@/store/useToastStore';

interface Props {
  onClose: () => void;
}

export function AccessModal({ onClose }: Props) {
  const { user } = useTwitchAuth();
  const [loginInput, setLoginInput] = useState('');
  const push = useToastStore((s) => s.push);

  const { moderators, addModerator, removeModerator, configured } = useModerators(
    user?.id ?? null,
    user?.login ?? null
  );
  const accessList = useModeratorAccess(user?.login ?? null);
  const { activeUid, setActiveScene } = useSessionStore();

  const isEditingOwnScene = !activeUid || (user && activeUid === user.id);

  async function handleAdd() {
    if (!loginInput.trim()) return;
    if (user && loginInput.trim().toLowerCase() === user.login.toLowerCase()) {
      push('Нельзя добавить самого себя в модераторы', 'error');
      return;
    }
    await addModerator(loginInput.trim());
    push(`«${loginInput.trim()}» добавлен как модератор`, 'success');
    setLoginInput('');
  }

  function switchToOwnScene() {
    if (!user) return;
    setActiveScene(user.id, null);
    push('Вы редактируете свою панель', 'info');
    onClose();
  }

  function switchToModerated(streamerUid: string, streamerLogin: string) {
    setActiveScene(streamerUid, streamerLogin);
    push(`Вы редактируете панель «${streamerLogin}» как модератор`, 'info');
    onClose();
  }

  if (!user) {
    return (
      <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <motion.div className="modal" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <h3>Доступ к панели</h3>
          <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>
            Сначала войдите через Twitch — модераторский доступ работает через ваш Twitch-аккаунт.
          </p>
          <div className="modal__actions">
            <button className="btn btn--primary" onClick={onClose}>Понятно</button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className="modal" style={{ width: 460 }} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <h3>Доступ к панели</h3>

        {!configured && (
          <p style={{ fontSize: 11.5, color: 'var(--text-faint)', marginTop: -8, marginBottom: 14 }}>
            Firebase не настроен — модераторский доступ работать не будет (см. README).
          </p>
        )}

        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
            <Users size={13} /> Модераторы вашей панели
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 0, marginBottom: 10 }}>
            Впишите Twitch-ник человека — он сможет войти через свой Twitch-аккаунт и редактировать вашу панель.
          </p>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              type="text"
              placeholder="twitch_ник"
              value={loginInput}
              onChange={(e) => setLoginInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              style={{
                flex: 1,
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '8px 10px',
                color: 'var(--text)',
                fontSize: 13,
              }}
            />
            <button className="btn btn--primary" onClick={handleAdd}>
              <UserPlus size={14} /> Добавить
            </button>
          </div>
          {moderators.length === 0 ? (
            <p style={{ fontSize: 12, color: 'var(--text-faint)' }}>Пока никто не добавлен.</p>
          ) : (
            moderators.map((m) => (
              <div
                key={m.loginLower}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 10px',
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  marginBottom: 6,
                  fontSize: 13,
                }}
              >
                <span>{m.loginLower}</span>
                <button
                  onClick={() => removeModerator(m.loginLower)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-faint)', cursor: 'pointer' }}
                  title="Убрать доступ"
                >
                  <X size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
            <ArrowRightLeft size={13} /> Переключение панелей
          </div>
          <div
            onClick={switchToOwnScene}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 10px',
              background: isEditingOwnScene ? 'var(--accent-soft)' : 'var(--card)',
              border: `1px solid ${isEditingOwnScene ? 'transparent' : 'var(--border)'}`,
              borderRadius: 8,
              marginBottom: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <span>Моя панель ({user.displayName})</span>
            {isEditingOwnScene && <Check size={14} color="var(--accent)" />}
          </div>
          {accessList.length === 0 ? (
            <p style={{ fontSize: 12, color: 'var(--text-faint)' }}>
              Пока нет панелей, к которым вам дали модераторский доступ.
            </p>
          ) : (
            accessList.map((a) => {
              const active = activeUid === a.streamerUid;
              return (
                <div
                  key={a.streamerUid}
                  onClick={() => switchToModerated(a.streamerUid, a.streamerLogin)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 10px',
                    background: active ? 'var(--accent-soft)' : 'var(--card)',
                    border: `1px solid ${active ? 'transparent' : 'var(--border)'}`,
                    borderRadius: 8,
                    marginBottom: 6,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  <span>Панель «{a.streamerLogin}»</span>
                  {active && <Check size={14} color="var(--accent)" />}
                </div>
              );
            })
          )}
        </div>

        <div className="modal__actions">
          <button className="btn btn--primary" onClick={onClose}>Готово</button>
        </div>
      </motion.div>
    </div>
  );
}
