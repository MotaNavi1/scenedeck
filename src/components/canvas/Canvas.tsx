import { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import { useSceneStore } from '@/store/useSceneStore';
import { useToastStore } from '@/store/useToastStore';
import { CanvasGrid } from './CanvasGrid';
import { SceneObjectView } from '@/components/objects/SceneObjectView';
import { ContextMenu, type ContextMenuState } from '@/components/ui/ContextMenu';
import { ZoomHud } from './ZoomHud';
import { Minimap } from './Minimap';
import { SearchBar } from './SearchBar';
import { Rulers } from './Rulers';
import { ObsFrameOverlay } from './ObsFrameOverlay';
import { createSceneObject } from '@/utils/createSceneObject';
import { detectObjectTypeFromFile, readFileAsDataURL } from '@/utils/fileType';

const MIN_SCALE = 0.1;
const MAX_SCALE = 4;

export function Canvas() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const objects = useSceneStore((s) => s.objects);
  const selectedIds = useSceneStore((s) => s.selectedIds);
  const grid = useSceneStore((s) => s.grid);
  const obsFrame = useSceneStore((s) => s.obsFrame);
  const transform = useSceneStore((s) => s.transform);
  const setTransform = useSceneStore((s) => s.setTransform);
  const select = useSceneStore((s) => s.select);
  const clearSelection = useSceneStore((s) => s.clearSelection);
  const addObject = useSceneStore((s) => s.addObject);
  const push = useToastStore((s) => s.push);

  const [spacePressed, setSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Отслеживаем зажатие пробела для панорамирования
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (e.code === 'Space' && !isTypingTarget(e.target)) setSpacePressed(true);
    }
    function up(e: KeyboardEvent) {
      if (e.code === 'Space') setSpacePressed(false);
    }
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const screenToCanvas = useCallback(
    (clientX: number, clientY: number) => {
      const rect = wrapperRef.current!.getBoundingClientRect();
      const x = (clientX - rect.left - transform.x) / transform.scale;
      const y = (clientY - rect.top - transform.y) / transform.scale;
      return { x, y };
    },
    [transform]
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const rect = wrapperRef.current!.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;

      const zoomFactor = Math.exp(-e.deltaY * 0.001);
      const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, transform.scale * zoomFactor));
      const scaleRatio = newScale / transform.scale;

      const newX = cursorX - (cursorX - transform.x) * scaleRatio;
      const newY = cursorY - (cursorY - transform.y) * scaleRatio;

      setTransform({ x: newX, y: newY, scale: newScale });
    },
    [transform, setTransform]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      setContextMenu(null);
      const isMiddle = e.button === 1;
      const isPanTrigger = isMiddle || (e.button === 0 && spacePressed);

      if (isPanTrigger) {
        e.preventDefault();
        setIsPanning(true);
        const startX = e.clientX;
        const startY = e.clientY;
        const origin = { x: transform.x, y: transform.y };
        function onMove(ev: MouseEvent) {
          setTransform({ x: origin.x + (ev.clientX - startX), y: origin.y + (ev.clientY - startY) });
        }
        function onUp() {
          setIsPanning(false);
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
        }
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        return;
      }

      if (e.button === 0 && e.target === wrapperRef.current) {
        clearSelection();
        const start = screenToCanvas(e.clientX, e.clientY);
        setMarquee({ x1: start.x, y1: start.y, x2: start.x, y2: start.y });

        function onMove(ev: MouseEvent) {
          const cur = screenToCanvas(ev.clientX, ev.clientY);
          setMarquee((m) => (m ? { ...m, x2: cur.x, y2: cur.y } : m));
        }
        function onUp() {
          setMarquee((m) => {
            if (m) {
              const minX = Math.min(m.x1, m.x2);
              const maxX = Math.max(m.x1, m.x2);
              const minY = Math.min(m.y1, m.y2);
              const maxY = Math.max(m.y1, m.y2);
              const hits = useSceneStore
                .getState()
                .objects.filter(
                  (o) => o.x < maxX && o.x + o.width > minX && o.y < maxY && o.y + o.height > minY
                )
                .map((o) => o.id);
              if (hits.length) select(hits);
            }
            return null;
          });
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
        }
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      }
    },
    [spacePressed, transform, setTransform, clearSelection, screenToCanvas, select]
  );

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length === 0) return;
      const drop = screenToCanvas(e.clientX, e.clientY);
      const maxLayer = Math.max(0, ...useSceneStore.getState().objects.map((o) => o.layer));

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const type = detectObjectTypeFromFile(file);
        if (!type) {
          push(`Формат файла «${file.name}» не поддерживается`, 'error');
          continue;
        }
        const dataUrl = await readFileAsDataURL(file);
        const obj = createSceneObject(
          type,
          { x: drop.x + i * 24, y: drop.y + i * 24, layer: maxLayer + i + 1 },
          { src: dataUrl }
        );
        obj.name = file.name;
        addObject(obj);
      }
      push('Файл добавлен на сцену', 'success');
    },
    [screenToCanvas, addObject, push]
  );

  return (
    <div
      ref={wrapperRef}
      className={`canvas-wrapper ${isPanning ? 'panning' : spacePressed ? 'space-pan' : ''}`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      <CanvasGrid grid={grid} transform={transform} />
      <Rulers transform={transform} />

      <div
        className="canvas-surface"
        style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})` }}
      >
        <ObsFrameOverlay frame={obsFrame} />
        {objects
          .slice()
          .sort((a, b) => a.layer - b.layer)
          .map((obj) => (
            <SceneObjectView
              key={obj.id}
              object={obj}
              isSelected={selectedIds.includes(obj.id)}
              transform={transform}
              onContextMenu={(e, id) => setContextMenu({ x: e.clientX, y: e.clientY, objectId: id })}
            />
          ))}
      </div>

      {marquee && (
        <div
          style={{
            position: 'absolute',
            left: Math.min(marquee.x1, marquee.x2) * transform.scale + transform.x,
            top: Math.min(marquee.y1, marquee.y2) * transform.scale + transform.y,
            width: Math.abs(marquee.x2 - marquee.x1) * transform.scale,
            height: Math.abs(marquee.y2 - marquee.y1) * transform.scale,
            border: '1px solid var(--accent)',
            background: 'rgba(230,72,60,0.1)',
            pointerEvents: 'none',
            zIndex: 999,
          }}
        />
      )}

      {objects.length === 0 && (
        <div className="empty-state">
          <LayoutGrid size={34} strokeWidth={1.3} />
          <h4>Рабочая область пуста</h4>
          <p>Перетащите файл сюда или используйте панель ниже</p>
        </div>
      )}

      {isDragOver && <div className="dropzone-overlay">Отпустите файл, чтобы добавить его на сцену</div>}

      <SearchBar />
      <Minimap transform={transform} objects={objects} onJump={(x, y) => setTransform({ x, y })} />
      <ZoomHud
        scale={transform.scale}
        onZoomIn={() => setTransform({ scale: Math.min(MAX_SCALE, transform.scale * 1.2) })}
        onZoomOut={() => setTransform({ scale: Math.max(MIN_SCALE, transform.scale / 1.2) })}
        onReset={() => setTransform({ x: 0, y: 0, scale: 1 })}
      />

      {contextMenu && <ContextMenu state={contextMenu} onClose={() => setContextMenu(null)} />}
    </div>
  );
}

function isTypingTarget(target: EventTarget | null) {
  const el = target as HTMLElement;
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}
