import { Eye, EyeOff, Lock, Unlock, Trash2, GripVertical } from 'lucide-react';
import { useSceneStore } from '@/store/useSceneStore';
import { iconForType } from '@/utils/objectIcons';

export function LayersPanel() {
  const objects = useSceneStore((s) => s.objects);
  const selectedIds = useSceneStore((s) => s.selectedIds);
  const select = useSceneStore((s) => s.select);
  const updateObject = useSceneStore((s) => s.updateObject);
  const removeObjects = useSceneStore((s) => s.removeObjects);
  const reorderObject = useSceneStore((s) => s.reorderObject);

  const sorted = [...objects].sort((a, b) => b.layer - a.layer);
  const dragId = { current: null as string | null };

  return (
    <div className="side-panel">
      <div className="side-panel__header">Слои ({objects.length})</div>
      <div className="side-panel__body">
        {sorted.length === 0 && (
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)' }}>Пока нет объектов на сцене.</p>
        )}
        {sorted.map((o) => {
          const Icon = iconForType(o.type);
          return (
            <div
              key={o.id}
              className={`layer-row ${selectedIds.includes(o.id) ? 'selected' : ''}`}
              draggable
              onDragStart={() => (dragId.current = o.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragId.current && dragId.current !== o.id) {
                  // Простая перестановка: переместить перетаскиваемый слой рядом с целевым
                  const from = objects.find((x) => x.id === dragId.current);
                  if (from) {
                    reorderObject(from.id, from.layer > o.layer ? 'down' : 'up');
                  }
                }
              }}
              onClick={() => select([o.id])}
            >
              <GripVertical size={13} style={{ opacity: 0.4, cursor: 'grab' }} />
              <Icon size={14} style={{ flexShrink: 0, opacity: 0.8 }} />
              <span className="layer-row__name">{o.name}</span>
              <div className="layer-row__icons">
                <button
                  title={o.visible ? 'Скрыть' : 'Показать'}
                  onClick={(e) => {
                    e.stopPropagation();
                    updateObject(o.id, { visible: !o.visible });
                  }}
                >
                  {o.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button
                  title={o.locked ? 'Разблокировать' : 'Заблокировать'}
                  onClick={(e) => {
                    e.stopPropagation();
                    updateObject(o.id, { locked: !o.locked });
                  }}
                >
                  {o.locked ? <Lock size={13} /> : <Unlock size={13} />}
                </button>
                <button
                  title="Удалить"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeObjects([o.id]);
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
