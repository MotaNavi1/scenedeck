import type { CanvasTransform, SceneObject } from '@/types';

interface Props {
  transform: CanvasTransform;
  objects: SceneObject[];
  onJump: (x: number, y: number) => void;
}

const MINIMAP_SCALE = 0.04; // насколько уменьшена сцена относительно мировых координат
const MINIMAP_SIZE = { w: 180, h: 120 };

export function Minimap({ transform, objects, onJump }: Props) {
  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    // Переводим клик по миникарте в мировые координаты и центрируем вид на них
    const worldX = (clickX - MINIMAP_SIZE.w / 2) / MINIMAP_SCALE;
    const worldY = (clickY - MINIMAP_SIZE.h / 2) / MINIMAP_SCALE;
    onJump(-worldX * transform.scale, -worldY * transform.scale);
  }

  return (
    <div className="minimap" onClick={handleClick} title="Клик — перейти к участку сцены">
      <svg width={MINIMAP_SIZE.w} height={MINIMAP_SIZE.h}>
        <g transform={`translate(${MINIMAP_SIZE.w / 2}, ${MINIMAP_SIZE.h / 2})`}>
          {objects.map((o) => (
            <rect
              key={o.id}
              x={o.x * MINIMAP_SCALE}
              y={o.y * MINIMAP_SCALE}
              width={Math.max(2, o.width * MINIMAP_SCALE)}
              height={Math.max(2, o.height * MINIMAP_SCALE)}
              fill="var(--accent)"
              opacity={0.6}
              rx={1}
            />
          ))}
          {/* Текущая видимая область */}
          <rect
            x={(-transform.x / transform.scale) * MINIMAP_SCALE}
            y={(-transform.y / transform.scale) * MINIMAP_SCALE}
            width={(window.innerWidth / transform.scale) * MINIMAP_SCALE}
            height={(window.innerHeight / transform.scale) * MINIMAP_SCALE}
            fill="none"
            stroke="var(--text)"
            strokeWidth={1}
            opacity={0.4}
          />
        </g>
      </svg>
    </div>
  );
}
