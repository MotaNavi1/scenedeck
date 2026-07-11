import { motion } from 'framer-motion';
import { useSceneStore } from '@/store/useSceneStore';

interface Props {
  onClose: () => void;
}

const PRESETS = [
  { label: '1920 × 1080 (Full HD)', width: 1920, height: 1080 },
  { label: '2560 × 1440 (2K)', width: 2560, height: 1440 },
  { label: '1280 × 720 (HD)', width: 1280, height: 720 },
  { label: '1080 × 1920 (вертикально)', width: 1080, height: 1920 },
];

export function ObsFrameModal({ onClose }: Props) {
  const obsFrame = useSceneStore((s) => s.obsFrame);
  const setObsFrame = useSceneStore((s) => s.setObsFrame);
  const setTransform = useSceneStore((s) => s.setTransform);

  function centerView() {
    // Центрирует вид так, чтобы рамка OBS оказалась посередине экрана.
    const cx = window.innerWidth / 2 - (obsFrame.x + obsFrame.width / 2);
    const cy = window.innerHeight / 2 - (obsFrame.y + obsFrame.height / 2);
    setTransform({ x: cx, y: cy, scale: 1 });
  }

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className="modal" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <h3>Область OBS</h3>
        <p style={{ fontSize: 12.5, color: 'var(--text-dim)', lineHeight: 1.6, marginTop: -8, marginBottom: 14 }}>
          Пунктирная рамка на холсте показывает, что реально попадёт в кадр OBS.
          Кладите объекты внутрь неё, чтобы они точно оказались на стриме.
        </p>

        <label className="field-check">
          <input type="checkbox" checked={obsFrame.visible} onChange={(e) => setObsFrame({ visible: e.target.checked })} />
          Показывать рамку
        </label>

        <div className="field">
          <label>Быстрый выбор разрешения</label>
          <select
            onChange={(e) => {
              const preset = PRESETS[Number(e.target.value)];
              if (preset) setObsFrame({ width: preset.width, height: preset.height });
            }}
            defaultValue=""
          >
            <option value="" disabled>
              Выберите пресет...
            </option>
            {PRESETS.map((p, i) => (
              <option key={p.label} value={i}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field-row">
          <div className="field">
            <label>Ширина</label>
            <input type="number" value={obsFrame.width} onChange={(e) => setObsFrame({ width: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label>Высота</label>
            <input type="number" value={obsFrame.height} onChange={(e) => setObsFrame({ height: Number(e.target.value) })} />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label>X</label>
            <input type="number" value={obsFrame.x} onChange={(e) => setObsFrame({ x: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label>Y</label>
            <input type="number" value={obsFrame.y} onChange={(e) => setObsFrame({ y: Number(e.target.value) })} />
          </div>
        </div>

        <div className="modal__actions">
          <button className="btn" onClick={centerView}>Показать рамку в центре</button>
          <button className="btn btn--primary" onClick={onClose}>Готово</button>
        </div>
      </motion.div>
    </div>
  );
}
