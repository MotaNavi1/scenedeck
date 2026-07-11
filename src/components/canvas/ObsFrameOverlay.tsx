import type { ObsFrameSettings } from '@/types';

interface Props {
  frame: ObsFrameSettings;
}

/**
 * Показывает в редакторе прямоугольник, соответствующий тому, что реально
 * попадёт в кадр OBS Browser Source (например, 1920×1080). Помогает понять,
 * куда класть объекты, чтобы они не оказались "за кадром".
 *
 * Рендерится внутри того же контейнера с трансформацией (canvas-surface),
 * что и объекты сцены — поэтому координаты берутся "как есть", в мировых
 * единицах, без ручного умножения на масштаб (масштаб уже применяет родитель).
 *
 * Это только визуальный ориентир редактора — в режиме вывода (?mode=view)
 * для OBS он не отображается.
 */
export function ObsFrameOverlay({ frame }: Props) {
  if (!frame.visible) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: frame.x,
        top: frame.y,
        width: frame.width,
        height: frame.height,
        border: '2px dashed var(--accent)',
        borderRadius: 4,
        pointerEvents: 'none',
        zIndex: 1,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -28,
          left: 0,
          fontSize: 12,
          color: 'var(--accent)',
          background: 'rgba(230, 72, 60, 0.15)',
          padding: '3px 9px',
          borderRadius: 5,
          whiteSpace: 'nowrap',
        }}
      >
        Кадр OBS · {frame.width}×{frame.height}
      </div>
    </div>
  );
}
