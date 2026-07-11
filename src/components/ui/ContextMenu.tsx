import { useEffect, useRef } from 'react';
import { Copy, Trash2, Layers, EyeOff, Lock, ArrowUpToLine, ArrowDownToLine, Edit3 } from 'lucide-react';
import { useSceneStore } from '@/store/useSceneStore';
import { useToastStore } from '@/store/useToastStore';

export interface ContextMenuState {
  x: number;
  y: number;
  objectId: string;
}

interface Props {
  state: ContextMenuState;
  onClose: () => void;
}

export function ContextMenu({ state, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const objects = useSceneStore((s) => s.objects);
  const removeObjects = useSceneStore((s) => s.removeObjects);
  const duplicateObjects = useSceneStore((s) => s.duplicateObjects);
  const reorderObject = useSceneStore((s) => s.reorderObject);
  const updateObject = useSceneStore((s) => s.updateObject);
  const push = useToastStore((s) => s.push);

  const object = objects.find((o) => o.id === state.objectId);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  if (!object) return null;

  return (
    <div ref={ref} className="menu" style={{ top: state.y, left: state.x }}>
      <div
        className="menu-item"
        onClick={() => {
          const newName = prompt('Новое имя объекта', object.name);
          if (newName) updateObject(object.id, { name: newName });
          onClose();
        }}
      >
        <Edit3 size={14} /> Переименовать
      </div>
      <div
        className="menu-item"
        onClick={() => {
          duplicateObjects([object.id]);
          onClose();
        }}
      >
        <Copy size={14} /> Дублировать
      </div>
      <div className="menu-separator" />
      <div
        className="menu-item"
        onClick={() => {
          reorderObject(object.id, 'front');
          onClose();
        }}
      >
        <ArrowUpToLine size={14} /> Переместить наверх
      </div>
      <div
        className="menu-item"
        onClick={() => {
          reorderObject(object.id, 'back');
          onClose();
        }}
      >
        <ArrowDownToLine size={14} /> Переместить вниз
      </div>
      <div className="menu-separator" />
      <div
        className="menu-item"
        onClick={() => {
          updateObject(object.id, { locked: !object.locked });
          onClose();
        }}
      >
        <Lock size={14} /> {object.locked ? 'Разблокировать' : 'Заблокировать'}
      </div>
      <div
        className="menu-item"
        onClick={() => {
          updateObject(object.id, { visible: !object.visible });
          onClose();
        }}
      >
        <EyeOff size={14} /> {object.visible ? 'Скрыть' : 'Показать'}
      </div>
      <div className="menu-separator" />
      <div
        className="menu-item danger"
        onClick={() => {
          removeObjects([object.id]);
          push(`«${object.name}» удалён`, 'info');
          onClose();
        }}
      >
        <Trash2 size={14} /> Удалить
      </div>
    </div>
  );
}
