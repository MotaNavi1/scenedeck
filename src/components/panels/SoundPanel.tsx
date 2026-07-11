import { useRef } from 'react';
import { Play, Pause, Trash2, Music, Upload, Repeat } from 'lucide-react';
import { useSceneStore } from '@/store/useSceneStore';
import { useToastStore } from '@/store/useToastStore';
import { readFileAsDataURL } from '@/utils/fileType';

/**
 * Отдельная панель для звуков. Звук не имеет позиции на холсте и не должен
 * выглядеть как "картинка с иконкой" среди объектов сцены — здесь его можно
 * добавить, включить/выключить, настроить громкость и повтор.
 * Реальное воспроизведение выполняет компонент SoundPlayer (см. рядом),
 * смонтированный один раз в App и в ViewApp — эта панель только управляет
 * состоянием (какие звуки играют).
 */
export function SoundPanel() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sounds = useSceneStore((s) => s.sounds);
  const addSound = useSceneStore((s) => s.addSound);
  const updateSound = useSceneStore((s) => s.updateSound);
  const removeSound = useSceneStore((s) => s.removeSound);
  const toggleSoundPlaying = useSceneStore((s) => s.toggleSoundPlaying);
  const push = useToastStore((s) => s.push);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const dataUrl = await readFileAsDataURL(file);
      addSound({ name: file.name, src: dataUrl, playing: false, loop: true, volume: 1 });
    }
    push('Звук добавлен', 'success');
  }

  return (
    <div className="side-panel">
      <div className="side-panel__header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>Звуки ({sounds.length})</span>
        <button className="icon-btn" title="Добавить звук" onClick={() => fileInputRef.current?.click()} style={{ width: 26, height: 26 }}>
          <Upload size={14} />
        </button>
      </div>
      <div className="side-panel__body">
        {sounds.length === 0 && (
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)' }}>
            Пока нет добавленных звуков. Нажмите на значок загрузки выше, чтобы добавить MP3/WAV/OGG.
          </p>
        )}
        {sounds.map((clip) => (
          <div key={clip.id} className="layer-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8, padding: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Music size={14} style={{ opacity: 0.8, flexShrink: 0 }} />
              <span className="layer-row__name" title={clip.name}>{clip.name}</span>
              <button
                title={clip.playing ? 'Остановить' : 'Воспроизвести'}
                onClick={() => toggleSoundPlaying(clip.id)}
                style={{
                  background: clip.playing ? 'var(--accent)' : 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  width: 26,
                  height: 26,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: clip.playing ? 'white' : 'var(--text-dim)',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                {clip.playing ? <Pause size={13} /> : <Play size={13} />}
              </button>
              <button
                title={clip.loop ? 'Повтор включён' : 'Повтор выключен'}
                onClick={() => updateSound(clip.id, { loop: !clip.loop })}
                style={{
                  background: 'none',
                  border: 'none',
                  color: clip.loop ? 'var(--accent)' : 'var(--text-faint)',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <Repeat size={14} />
              </button>
              <button
                title="Удалить"
                onClick={() => removeSound(clip.id)}
                style={{ background: 'none', border: 'none', color: 'var(--text-faint)', cursor: 'pointer', flexShrink: 0 }}
              >
                <Trash2 size={13} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10.5, color: 'var(--text-faint)', width: 44 }}>{Math.round(clip.volume * 100)}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(clip.volume * 100)}
                onChange={(e) => updateSound(clip.id, { volume: Number(e.target.value) / 100 })}
                style={{ flex: 1 }}
              />
            </div>
          </div>
        ))}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/mpeg,audio/wav,audio/ogg,audio/mp3"
        style={{ display: 'none' }}
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
