import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSceneStore } from '@/store/useSceneStore';
import { useToastStore } from '@/store/useToastStore';
import { createSceneObject } from '@/utils/createSceneObject';
import { parseYouTubeId, parseTwitchUrl } from '@/utils/fileType';
import type { SceneObjectType } from '@/types';

interface Props {
  type: SceneObjectType;
  onClose: () => void;
}

const titles: Record<string, string> = {
  youtube: 'Добавить YouTube видео',
  twitch: 'Добавить Twitch',
  browser: 'Добавить Browser Source',
  text: 'Добавить текст',
  widget: 'Добавить виджет (HTML)',
};

export function AddMediaModal({ type, onClose }: Props) {
  const [value, setValue] = useState('');
  const addObject = useSceneStore((s) => s.addObject);
  const objects = useSceneStore((s) => s.objects);
  const push = useToastStore((s) => s.push);

  function handleAdd() {
    const maxLayer = Math.max(0, ...objects.map((o) => o.layer));
    const center = { x: window.innerWidth / 2 - 240, y: window.innerHeight / 2 - 135, layer: maxLayer + 1 };

    if (type === 'youtube') {
      const id = parseYouTubeId(value);
      if (!id) return push('Не удалось распознать ссылку YouTube', 'error');
      addObject(createSceneObject('youtube', center, { videoId: id }));
    } else if (type === 'twitch') {
      const parsed = parseTwitchUrl(value);
      addObject(createSceneObject('twitch', center, { ...parsed }));
    } else if (type === 'browser') {
      const url = /^https?:\/\//.test(value) ? value : `https://${value}`;
      addObject(createSceneObject('browser', center, { url }));
    } else if (type === 'text') {
      addObject(createSceneObject('text', center, { content: value || 'Новый текст' }));
    } else if (type === 'widget') {
      addObject(createSceneObject('widget', center, { html: value || '<div style="color:white">Виджет</div>' }));
    }
    push('Объект добавлен на сцену', 'success');
    onClose();
  }

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        className="modal"
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.15 }}
      >
        <h3>{titles[type]}</h3>
        <div className="field">
          <label>{fieldLabel(type)}</label>
          {type === 'text' || type === 'widget' ? (
            <textarea rows={4} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
          ) : (
            <input type="text" value={value} onChange={(e) => setValue(e.target.value)} autoFocus placeholder={placeholder(type)} />
          )}
        </div>
        <div className="modal__actions">
          <button className="btn" onClick={onClose}>Отмена</button>
          <button className="btn btn--primary" onClick={handleAdd}>Добавить</button>
        </div>
      </motion.div>
    </div>
  );
}

function fieldLabel(type: string) {
  if (type === 'youtube') return 'Ссылка на видео или ID';
  if (type === 'twitch') return 'Ссылка на канал / видео / клип';
  if (type === 'browser') return 'URL сайта';
  if (type === 'text') return 'Текст';
  if (type === 'widget') return 'HTML-код виджета';
  return '';
}

function placeholder(type: string) {
  if (type === 'youtube') return 'https://youtube.com/watch?v=...';
  if (type === 'twitch') return 'https://twitch.tv/имя_канала';
  if (type === 'browser') return 'https://example.com';
  return '';
}
