import { motion } from 'framer-motion';
import { useSceneStore } from '@/store/useSceneStore';

interface Props {
  onClose: () => void;
}

export function GridSettingsModal({ onClose }: Props) {
  const grid = useSceneStore((s) => s.grid);
  const setGrid = useSceneStore((s) => s.setGrid);

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className="modal" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <h3>Настройки сетки</h3>

        <label className="field-check">
          <input type="checkbox" checked={grid.visible} onChange={(e) => setGrid({ visible: e.target.checked })} />
          Показывать сетку
        </label>
        <label className="field-check">
          <input type="checkbox" checked={grid.snap} onChange={(e) => setGrid({ snap: e.target.checked })} />
          Привязка объектов к сетке
        </label>

        <div className="field">
          <label>Размер клетки: {grid.size}px</label>
          <input
            type="range"
            min={10}
            max={200}
            value={grid.size}
            onChange={(e) => setGrid({ size: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label>Прозрачность: {Math.round(grid.opacity * 100)}%</label>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(grid.opacity * 100)}
            onChange={(e) => setGrid({ opacity: Number(e.target.value) / 100 })}
          />
        </div>
        <div className="field">
          <label>Цвет</label>
          <input type="color" value={grid.color} onChange={(e) => setGrid({ color: e.target.value })} style={{ width: '100%', height: 36 }} />
        </div>

        <div className="modal__actions">
          <button className="btn btn--primary" onClick={onClose}>Готово</button>
        </div>
      </motion.div>
    </div>
  );
}
