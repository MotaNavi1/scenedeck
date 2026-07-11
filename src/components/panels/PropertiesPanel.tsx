import { useSceneStore } from '@/store/useSceneStore';
import type {
  SceneObject,
  TextObjectProps,
  VideoObjectProps,
  AudioObjectProps,
  YouTubeObjectProps,
  TwitchObjectProps,
  BrowserObjectProps,
  ImageObjectProps,
  WidgetObjectProps,
} from '@/types';

export function PropertiesPanel() {
  const objects = useSceneStore((s) => s.objects);
  const selectedIds = useSceneStore((s) => s.selectedIds);
  const updateObject = useSceneStore((s) => s.updateObject);
  const commit = useSceneStore((s) => s.commit);

  const selected = objects.filter((o) => selectedIds.includes(o.id));

  if (selected.length === 0) {
    return (
      <div className="side-panel">
        <div className="side-panel__header">Свойства</div>
        <div className="side-panel__body">
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)' }}>
            Выделите объект на сцене, чтобы изменить его свойства.
          </p>
        </div>
      </div>
    );
  }

  if (selected.length > 1) {
    return (
      <div className="side-panel">
        <div className="side-panel__header">Свойства ({selected.length} объектов)</div>
        <div className="side-panel__body">
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)', marginBottom: 12 }}>
            Выделено несколько объектов. Общие свойства для группового изменения:
          </p>
          <OpacityAndTransform
            values={{ opacity: selected[0].opacity }}
            onChange={(patch) => {
              selectedIds.forEach((id) => updateObject(id, patch));
              commit();
            }}
          />
        </div>
      </div>
    );
  }

  const obj = selected[0];

  function patch(p: Partial<SceneObject>) {
    updateObject(obj.id, p);
  }
  function patchAndCommit(p: Partial<SceneObject>) {
    updateObject(obj.id, p);
    commit();
  }

  return (
    <div className="side-panel">
      <div className="side-panel__header">Свойства</div>
      <div className="side-panel__body">
        <div className="field">
          <label>Название</label>
          <input
            type="text"
            value={obj.name}
            onChange={(e) => patch({ name: e.target.value })}
            onBlur={() => commit()}
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label>X</label>
            <input type="number" value={Math.round(obj.x)} onChange={(e) => patch({ x: Number(e.target.value) })} onBlur={() => commit()} />
          </div>
          <div className="field">
            <label>Y</label>
            <input type="number" value={Math.round(obj.y)} onChange={(e) => patch({ y: Number(e.target.value) })} onBlur={() => commit()} />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label>Ширина</label>
            <input type="number" value={Math.round(obj.width)} onChange={(e) => patch({ width: Number(e.target.value) })} onBlur={() => commit()} />
          </div>
          <div className="field">
            <label>Высота</label>
            <input type="number" value={Math.round(obj.height)} onChange={(e) => patch({ height: Number(e.target.value) })} onBlur={() => commit()} />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label>Поворот</label>
            <input type="number" value={Math.round(obj.rotation)} onChange={(e) => patch({ rotation: Number(e.target.value) })} onBlur={() => commit()} />
          </div>
          <div className="field">
            <label>Слой</label>
            <input type="number" value={obj.layer} onChange={(e) => patchAndCommit({ layer: Number(e.target.value) })} />
          </div>
        </div>

        <div className="field">
          <label>Прозрачность: {Math.round(obj.opacity * 100)}%</label>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(obj.opacity * 100)}
            onChange={(e) => patch({ opacity: Number(e.target.value) / 100 })}
            onMouseUp={() => commit()}
          />
        </div>

        <label className="field-check">
          <input type="checkbox" checked={obj.locked} onChange={(e) => patchAndCommit({ locked: e.target.checked })} />
          Заблокирован
        </label>
        <label className="field-check">
          <input type="checkbox" checked={obj.visible} onChange={(e) => patchAndCommit({ visible: e.target.checked })} />
          Виден
        </label>

        <div className="menu-separator" style={{ margin: '14px 0' }} />

        <TypeSpecificFields object={obj} patch={patch} commit={commit} />
      </div>
    </div>
  );
}

function OpacityAndTransform({
  values,
  onChange,
}: {
  values: { opacity: number };
  onChange: (p: Partial<SceneObject>) => void;
}) {
  return (
    <div className="field">
      <label>Прозрачность: {Math.round(values.opacity * 100)}%</label>
      <input
        type="range"
        min={0}
        max={100}
        defaultValue={Math.round(values.opacity * 100)}
        onChange={(e) => onChange({ opacity: Number(e.target.value) / 100 })}
      />
    </div>
  );
}

function TypeSpecificFields({
  object,
  patch,
  commit,
}: {
  object: SceneObject;
  patch: (p: Partial<SceneObject>) => void;
  commit: () => void;
}) {
  switch (object.type) {
    case 'image':
    case 'gif': {
      const o = object as ImageObjectProps;
      return (
        <div className="field">
          <label>Источник (URL)</label>
          <input type="text" value={o.src} onChange={(e) => patch({ src: e.target.value } as any)} onBlur={commit} />
        </div>
      );
    }
    case 'video': {
      const o = object as VideoObjectProps;
      return (
        <>
          <div className="field">
            <label>Источник (URL)</label>
            <input type="text" value={o.src} onChange={(e) => patch({ src: e.target.value } as any)} onBlur={commit} />
          </div>
          <label className="field-check">
            <input type="checkbox" checked={o.autoplay} onChange={(e) => patch({ autoplay: e.target.checked } as any)} />
            Автовоспроизведение
          </label>
          <label className="field-check">
            <input type="checkbox" checked={o.loop} onChange={(e) => patch({ loop: e.target.checked } as any)} />
            Loop
          </label>
          <label className="field-check">
            <input type="checkbox" checked={o.muted} onChange={(e) => patch({ muted: e.target.checked } as any)} />
            Без звука (Mute)
          </label>
          <div className="field">
            <label>Громкость: {Math.round(o.volume * 100)}%</label>
            <input type="range" min={0} max={100} value={Math.round(o.volume * 100)} onChange={(e) => patch({ volume: Number(e.target.value) / 100 } as any)} />
          </div>
          <div className="field">
            <label>Скорость воспроизведения: {o.playbackRate}x</label>
            <input type="range" min={0.25} max={2} step={0.25} value={o.playbackRate} onChange={(e) => patch({ playbackRate: Number(e.target.value) } as any)} />
          </div>
        </>
      );
    }
    case 'audio': {
      const o = object as AudioObjectProps;
      return (
        <>
          <div className="field">
            <label>Источник (URL)</label>
            <input type="text" value={o.src} onChange={(e) => patch({ src: e.target.value } as any)} onBlur={commit} />
          </div>
          <label className="field-check">
            <input type="checkbox" checked={o.autoplay} onChange={(e) => patch({ autoplay: e.target.checked } as any)} />
            Автовоспроизведение
          </label>
          <label className="field-check">
            <input type="checkbox" checked={o.loop} onChange={(e) => patch({ loop: e.target.checked } as any)} />
            Loop
          </label>
          <div className="field">
            <label>Громкость: {Math.round(o.volume * 100)}%</label>
            <input type="range" min={0} max={100} value={Math.round(o.volume * 100)} onChange={(e) => patch({ volume: Number(e.target.value) / 100 } as any)} />
          </div>
        </>
      );
    }
    case 'youtube': {
      const o = object as YouTubeObjectProps;
      return (
        <>
          <div className="field">
            <label>Video ID</label>
            <input type="text" value={o.videoId} onChange={(e) => patch({ videoId: e.target.value } as any)} onBlur={commit} />
          </div>
          <label className="field-check">
            <input type="checkbox" checked={o.autoplay} onChange={(e) => patch({ autoplay: e.target.checked } as any)} />
            Автовоспроизведение
          </label>
          <label className="field-check">
            <input type="checkbox" checked={o.loop} onChange={(e) => patch({ loop: e.target.checked } as any)} />
            Loop
          </label>
          <label className="field-check">
            <input type="checkbox" checked={o.muted} onChange={(e) => patch({ muted: e.target.checked } as any)} />
            Без звука
          </label>
          <label className="field-check">
            <input type="checkbox" checked={o.controls} onChange={(e) => patch({ controls: e.target.checked } as any)} />
            Показывать controls
          </label>
          <div className="field">
            <label>Начало (сек)</label>
            <input type="number" value={o.startSeconds} onChange={(e) => patch({ startSeconds: Number(e.target.value) } as any)} onBlur={commit} />
          </div>
        </>
      );
    }
    case 'twitch': {
      const o = object as TwitchObjectProps;
      return (
        <>
          <div className="field">
            <label>Тип встраивания</label>
            <select value={o.embedType} onChange={(e) => patch({ embedType: e.target.value as any } as any)}>
              <option value="channel">Канал</option>
              <option value="video">Видео (VOD)</option>
              <option value="clip">Клип</option>
            </select>
          </div>
          {o.embedType === 'channel' && (
            <div className="field">
              <label>Имя канала</label>
              <input type="text" value={o.channel || ''} onChange={(e) => patch({ channel: e.target.value } as any)} onBlur={commit} />
            </div>
          )}
          {o.embedType === 'video' && (
            <div className="field">
              <label>ID видео</label>
              <input type="text" value={o.videoId || ''} onChange={(e) => patch({ videoId: e.target.value } as any)} onBlur={commit} />
            </div>
          )}
          {o.embedType === 'clip' && (
            <div className="field">
              <label>Slug клипа</label>
              <input type="text" value={o.clipSlug || ''} onChange={(e) => patch({ clipSlug: e.target.value } as any)} onBlur={commit} />
            </div>
          )}
          <label className="field-check">
            <input type="checkbox" checked={o.muted} onChange={(e) => patch({ muted: e.target.checked } as any)} />
            Без звука
          </label>
        </>
      );
    }
    case 'browser': {
      const o = object as BrowserObjectProps;
      return (
        <>
          <div className="field">
            <label>URL</label>
            <input type="text" value={o.url} onChange={(e) => patch({ url: e.target.value } as any)} onBlur={commit} />
          </div>
          <div className="field">
            <label>Автообновление (сек, 0 — выкл.)</label>
            <input type="number" value={o.refreshInterval} onChange={(e) => patch({ refreshInterval: Number(e.target.value) } as any)} onBlur={commit} />
          </div>
          <div className="field">
            <label>Масштаб контента: {Math.round(o.scale * 100)}%</label>
            <input type="range" min={25} max={200} value={Math.round(o.scale * 100)} onChange={(e) => patch({ scale: Number(e.target.value) / 100 } as any)} />
          </div>
        </>
      );
    }
    case 'text': {
      const o = object as TextObjectProps;
      return (
        <>
          <div className="field">
            <label>Текст</label>
            <textarea rows={3} value={o.content} onChange={(e) => patch({ content: e.target.value } as any)} onBlur={commit} />
          </div>
          <div className="field">
            <label>Шрифт</label>
            <select value={o.fontFamily} onChange={(e) => patch({ fontFamily: e.target.value } as any)}>
              <option value="Inter, sans-serif">Inter</option>
              <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
              <option value="Georgia, serif">Georgia</option>
              <option value="'Courier New', monospace">Courier New</option>
              <option value="Impact, sans-serif">Impact</option>
            </select>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Размер</label>
              <input type="number" value={o.fontSize} onChange={(e) => patch({ fontSize: Number(e.target.value) } as any)} onBlur={commit} />
            </div>
            <div className="field">
              <label>Толщина</label>
              <input type="number" step={100} min={100} max={900} value={o.fontWeight} onChange={(e) => patch({ fontWeight: Number(e.target.value) } as any)} onBlur={commit} />
            </div>
          </div>
          <label className="field-check">
            <input type="checkbox" checked={o.italic} onChange={(e) => patch({ italic: e.target.checked } as any)} />
            Курсив
          </label>
          <label className="field-check">
            <input type="checkbox" checked={o.underline} onChange={(e) => patch({ underline: e.target.checked } as any)} />
            Подчёркивание
          </label>
          <label className="field-check">
            <input type="checkbox" checked={o.shadow} onChange={(e) => patch({ shadow: e.target.checked } as any)} />
            Тень
          </label>
          <div className="field">
            <label>Выравнивание</label>
            <select value={o.align} onChange={(e) => patch({ align: e.target.value as any } as any)}>
              <option value="left">Слева</option>
              <option value="center">По центру</option>
              <option value="right">Справа</option>
            </select>
          </div>
          <div className="field">
            <label>Цвет текста</label>
            <input type="color" value={o.color} onChange={(e) => patch({ color: e.target.value } as any)} style={{ width: '100%', height: 34 }} />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Обводка</label>
              <input type="color" value={o.strokeColor} onChange={(e) => patch({ strokeColor: e.target.value } as any)} style={{ width: '100%', height: 34 }} />
            </div>
            <div className="field">
              <label>Толщина обводки</label>
              <input type="number" min={0} max={10} value={o.strokeWidth} onChange={(e) => patch({ strokeWidth: Number(e.target.value) } as any)} onBlur={commit} />
            </div>
          </div>
          <div className="field">
            <label>Интервал между буквами</label>
            <input type="number" value={o.letterSpacing} onChange={(e) => patch({ letterSpacing: Number(e.target.value) } as any)} onBlur={commit} />
          </div>
        </>
      );
    }
    case 'widget': {
      const o = object as WidgetObjectProps;
      return (
        <div className="field">
          <label>HTML-код</label>
          <textarea rows={6} value={o.html} onChange={(e) => patch({ html: e.target.value } as any)} onBlur={commit} />
        </div>
      );
    }
    default:
      return null;
  }
}
