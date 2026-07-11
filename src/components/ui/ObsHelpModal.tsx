import { motion } from 'framer-motion';
import { buildViewUrl } from '@/services/twitchAuth';
import { useTwitchAuth } from '@/hooks/useTwitchAuth';
import { useSessionStore } from '@/store/useSessionStore';

interface Props {
  onClose: () => void;
}

export function ObsHelpModal({ onClose }: Props) {
  const { user } = useTwitchAuth();
  const activeUid = useSessionStore((s) => s.activeUid);
  const sceneUid = activeUid || user?.id;
  const viewUrl = sceneUid ? buildViewUrl(sceneUid) : `${window.location.origin}${import.meta.env.BASE_URL}?mode=view`;

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className="modal" style={{ width: 500 }} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <h3>Как открыть SceneDeck в OBS</h3>
        <p style={{ fontSize: 12.5, color: 'var(--text-dim)', lineHeight: 1.6 }}>
          Важно: в OBS нужно вставлять ссылку на <b>режим вывода</b>, а не адрес самого редактора —
          иначе в OBS отобразится вся программа с панелями, а не только объекты сцены на прозрачном фоне.
        </p>
        <ol style={{ fontSize: 13, color: 'var(--text-dim)', lineHeight: 1.7, paddingLeft: 18 }}>
          <li>Откройте OBS Studio.</li>
          <li>В списке «Источники» нажмите «+» и выберите <b>Browser Source</b> (Браузер).</li>
          <li>Создайте новый источник и вставьте эту ссылку в поле URL:</li>
        </ol>
        <div className="field">
          <input type="text" readOnly value={viewUrl} onFocus={(e) => e.target.select()} />
        </div>
        {!user && (
          <p style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>
            Это временная ссылка, которая работает только в этом браузере на этом компьютере.
            Чтобы получить постоянную ссылку с синхронизацией из любого места — войдите через Twitch
            (кнопка в правом верхнем углу).
          </p>
        )}
        <ol start={4} style={{ fontSize: 13, color: 'var(--text-dim)', lineHeight: 1.7, paddingLeft: 18 }}>
          <li>Укажите ширину и высоту, совпадающие с разрешением вашей сцены (например, 1920×1080).</li>
          <li>Нажмите ОК — сцена появится поверх вашего стрима на прозрачном фоне и будет обновляться в реальном времени.</li>
        </ol>
        <div className="modal__actions">
          <button className="btn btn--primary" onClick={onClose}>Понятно</button>
        </div>
      </motion.div>
    </div>
  );
}
