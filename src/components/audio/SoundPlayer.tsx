import { useEffect, useRef } from 'react';
import type { SoundClip } from '@/types';

interface Props {
  sounds: SoundClip[];
}

/**
 * Рендерит невидимые <audio> элементы для каждого звука и синхронизирует
 * их play/pause/loop/volume с состоянием. Используется и в редакторе
 * (для прослушивания), и в режиме вывода (?mode=view) — там же звук
 * реально попадает в OBS Browser Source.
 */
export function SoundPlayer({ sounds }: Props) {
  return (
    <>
      {sounds.map((clip) => (
        <SingleSound key={clip.id} clip={clip} />
      ))}
    </>
  );
}

function SingleSound({ clip }: { clip: SoundClip }) {
  const ref = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (clip.playing) {
      el.play().catch(() => {
        // Автовоспроизведение может быть заблокировано браузером до первого
        // клика пользователя по странице — это нормальное поведение браузеров.
      });
    } else {
      el.pause();
    }
  }, [clip.playing]);

  useEffect(() => {
    if (ref.current) ref.current.volume = clip.volume;
  }, [clip.volume]);

  if (!clip.src) return null;

  return <audio ref={ref} src={clip.src} loop={clip.loop} style={{ display: 'none' }} />;
}
