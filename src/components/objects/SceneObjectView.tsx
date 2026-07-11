import { useCallback, useRef } from 'react';
import type { SceneObject, CanvasTransform } from '@/types';
import { useSceneStore } from '@/store/useSceneStore';
import { broadcastLivePosition, broadcastLivePositionImmediate } from '@/services/liveBroadcast';
import { ObjectContent } from './ObjectContent';

interface Props {
  object: SceneObject;
  isSelected: boolean;
  transform: CanvasTransform;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
}

/**
 * ВАЖНО (производительность): во время перетаскивания/ресайза/поворота мы
 * НЕ пишем в глобальный store на каждый пиксель движения мыши — это раньше
 * вызывало перерисовку всего холста (миникарта, линейки, панель свойств,
 * список слоёв) 60+ раз в секунду и создавало лаги, особенно при большом
 * количестве объектов. Вместо этого мы двигаем DOM-узлы напрямую через ref
 * (в обход React), а в store пишем один раз — когда отпускаем мышь.
 *
 * Параллельно с этим (throttled) мы транслируем координаты в Firebase через
 * liveBroadcast — это отдельный, лёгкий канал, который читает страница
 * вывода (OBS), чтобы движение объектов там было плавным, а не "прыжком"
 * к финальной точке при отпускании мыши.
 */
export function SceneObjectView({ object, isSelected, transform, onContextMenu }: Props) {
  const nodeRef = useRef<HTMLDivElement>(null);

  const select = useSceneStore((s) => s.select);
  const toggleSelect = useSceneStore((s) => s.toggleSelect);
  const updateObject = useSceneStore((s) => s.updateObject);
  const commit = useSceneStore((s) => s.commit);
  const grid = useSceneStore((s) => s.grid);

  const snap = useCallback(
    (val: number) => (grid.snap ? Math.round(val / grid.size) * grid.size : val),
    [grid.snap, grid.size]
  );

  const handlePointerDown = useCallback(
    (e: React.MouseEvent) => {
      if (object.locked) return;

      // Правая/средняя кнопка мыши: только выделяем объект (чтобы работали
      // контекстное меню и панель свойств), но НЕ запускаем перетаскивание —
      // иначе оставались "зависшие" обработчики, которые мешали контекстному
      // меню и клику по "Удалить".
      if (e.button !== 0) {
        if (!isSelected) select([object.id]);
        return;
      }

      e.stopPropagation();
      if (e.shiftKey) {
        toggleSelect(object.id);
      } else if (!isSelected) {
        select([object.id]);
      }

      const startX = e.clientX;
      const startY = e.clientY;
      const currentSelection = useSceneStore.getState().selectedIds.includes(object.id)
        ? useSceneStore.getState().selectedIds
        : [object.id];
      const allObjects = useSceneStore.getState().objects;

      // Кэшируем DOM-узлы и исходные координаты всех перемещаемых объектов один раз,
      // до начала движения — дальше работаем только с ними, без обращений к store.
      const dragItems = currentSelection
        .map((id) => {
          const el = document.querySelector<HTMLDivElement>(`[data-object-id="${id}"]`);
          const o = allObjects.find((x) => x.id === id);
          if (!el || !o || o.locked) return null;
          return { id, el, origX: o.x, origY: o.y, width: o.width, height: o.height, rotation: o.rotation };
        })
        .filter(
          (v): v is { id: string; el: HTMLDivElement; origX: number; origY: number; width: number; height: number; rotation: number } =>
            v !== null
        );

      let latest = { dx: 0, dy: 0 };
      let rafId = 0;

      // Сразу поправляем возможное устаревшее положение в OBS перед началом движения.
      dragItems.forEach((item) => {
        broadcastLivePositionImmediate(item.id, {
          x: item.origX,
          y: item.origY,
          width: item.width,
          height: item.height,
          rotation: item.rotation,
        });
      });

      function applyFrame() {
        rafId = 0;
        for (const item of dragItems) {
          const newX = snap(item.origX + latest.dx);
          const newY = snap(item.origY + latest.dy);
          item.el.style.left = `${newX}px`;
          item.el.style.top = `${newY}px`;
          broadcastLivePosition(item.id, {
            x: newX,
            y: newY,
            width: item.width,
            height: item.height,
            rotation: item.rotation,
          });
        }
      }

      function onMove(ev: MouseEvent) {
        latest = {
          dx: (ev.clientX - startX) / transform.scale,
          dy: (ev.clientY - startY) / transform.scale,
        };
        if (!rafId) rafId = requestAnimationFrame(applyFrame);
      }

      function onUp() {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        // Записываем в store итоговые координаты один раз для всех сдвинутых объектов,
        // и сразу же (в обход троттлинга) досылаем точную финальную позицию в live-канал —
        // иначе OBS мог "застрять" на последнем промежуточном, неточном положении.
        dragItems.forEach((item) => {
          const finalX = snap(item.origX + latest.dx);
          const finalY = snap(item.origY + latest.dy);
          updateObject(item.id, { x: finalX, y: finalY } as any);
          broadcastLivePositionImmediate(item.id, {
            x: finalX,
            y: finalY,
            width: item.width,
            height: item.height,
            rotation: item.rotation,
          });
        });
        commit();
      }

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [object, isSelected, transform.scale, select, toggleSelect, updateObject, commit, snap]
  );

  const handleResizeStart = useCallback(
    (e: React.MouseEvent, corner: string) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const origW = object.width;
      const origH = object.height;
      const origX = object.x;
      const origY = object.y;
      const el = nodeRef.current;
      if (!el) return;

      let latest = { w: origW, h: origH, x: origX, y: origY };
      let rafId = 0;

      // Сразу поправляем возможное устаревшее положение в OBS перед началом ресайза.
      broadcastLivePositionImmediate(object.id, { x: origX, y: origY, width: origW, height: origH, rotation: object.rotation });

      function applyFrame() {
        rafId = 0;
        if (!el) return;
        el.style.width = `${latest.w}px`;
        el.style.height = `${latest.h}px`;
        el.style.left = `${latest.x}px`;
        el.style.top = `${latest.y}px`;
        broadcastLivePosition(object.id, {
          x: latest.x,
          y: latest.y,
          width: latest.w,
          height: latest.h,
          rotation: object.rotation,
        });
      }

      function onMove(ev: MouseEvent) {
        const dx = (ev.clientX - startX) / transform.scale;
        const dy = (ev.clientY - startY) / transform.scale;

        let newW = origW;
        let newH = origH;
        let newX = origX;
        let newY = origY;

        if (corner.includes('e')) newW = Math.max(20, origW + dx);
        if (corner.includes('s')) newH = Math.max(20, origH + dy);
        if (corner.includes('w')) {
          newW = Math.max(20, origW - dx);
          newX = origX + (origW - newW);
        }
        if (corner.includes('n')) {
          newH = Math.max(20, origH - dy);
          newY = origY + (origH - newH);
        }

        latest = { w: snap(newW), h: snap(newH), x: snap(newX), y: snap(newY) };
        if (!rafId) rafId = requestAnimationFrame(applyFrame);
      }

      function onUp() {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        updateObject(object.id, { width: latest.w, height: latest.h, x: latest.x, y: latest.y } as any);
        broadcastLivePositionImmediate(object.id, {
          x: latest.x,
          y: latest.y,
          width: latest.w,
          height: latest.h,
          rotation: object.rotation,
        });
        commit();
      }

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [object, transform.scale, updateObject, commit, snap]
  );

  const handleRotateStart = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const el = nodeRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
      const origRotation = object.rotation;

      let latestRotation = origRotation;
      let rafId = 0;

      // Сразу поправляем возможное устаревшее положение в OBS перед началом поворота.
      broadcastLivePositionImmediate(object.id, {
        x: object.x,
        y: object.y,
        width: object.width,
        height: object.height,
        rotation: origRotation,
      });

      function applyFrame() {
        rafId = 0;
        if (!el) return;
        el.style.transform = `rotate(${latestRotation}deg)`;
        broadcastLivePosition(object.id, {
          x: object.x,
          y: object.y,
          width: object.width,
          height: object.height,
          rotation: latestRotation,
        });
      }

      function onMove(ev: MouseEvent) {
        const angle = Math.atan2(ev.clientY - centerY, ev.clientX - centerX) * (180 / Math.PI);
        latestRotation = Math.round(origRotation + (angle - startAngle));
        if (!rafId) rafId = requestAnimationFrame(applyFrame);
      }

      function onUp() {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        updateObject(object.id, { rotation: latestRotation } as any);
        broadcastLivePositionImmediate(object.id, {
          x: object.x,
          y: object.y,
          width: object.width,
          height: object.height,
          rotation: latestRotation,
        });
        commit();
      }

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [object, updateObject, commit]
  );

  if (!object.visible) return null;

  return (
    <div
      ref={nodeRef}
      data-object-id={object.id}
      className={`scene-object ${isSelected ? 'selected' : ''}`}
      style={{
        left: object.x,
        top: object.y,
        width: object.width,
        height: object.height,
        transform: `rotate(${object.rotation}deg)`,
        zIndex: object.layer,
      }}
      onMouseDown={handlePointerDown}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isSelected) select([object.id]);
        onContextMenu(e, object.id);
      }}
    >
      <div className="scene-object__label">{object.name}</div>
      <div className="scene-object__frame">
        <ObjectContent object={object} />
      </div>
      {isSelected && !object.locked && (
        <>
          <div className="resize-handle nw" onMouseDown={(e) => handleResizeStart(e, 'nw')} />
          <div className="resize-handle ne" onMouseDown={(e) => handleResizeStart(e, 'ne')} />
          <div className="resize-handle sw" onMouseDown={(e) => handleResizeStart(e, 'sw')} />
          <div className="resize-handle se" onMouseDown={(e) => handleResizeStart(e, 'se')} />
          <div className="resize-handle n" onMouseDown={(e) => handleResizeStart(e, 'n')} />
          <div className="resize-handle s" onMouseDown={(e) => handleResizeStart(e, 's')} />
          <div className="resize-handle e" onMouseDown={(e) => handleResizeStart(e, 'e')} />
          <div className="resize-handle w" onMouseDown={(e) => handleResizeStart(e, 'w')} />
          <div className="resize-handle rotate" onMouseDown={handleRotateStart} />
        </>
      )}
    </div>
  );
}
