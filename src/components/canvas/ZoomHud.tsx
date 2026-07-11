import { Plus, Minus, Maximize } from 'lucide-react';

interface Props {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

export function ZoomHud({ scale, onZoomIn, onZoomOut, onReset }: Props) {
  return (
    <div className="zoom-hud">
      <button onClick={onZoomOut} title="Уменьшить">
        <Minus size={14} />
      </button>
      <span style={{ minWidth: 40, textAlign: 'center' }}>{Math.round(scale * 100)}%</span>
      <button onClick={onZoomIn} title="Увеличить">
        <Plus size={14} />
      </button>
      <button onClick={onReset} title="Сбросить вид (по центру, 100%)">
        <Maximize size={13} />
      </button>
    </div>
  );
}
