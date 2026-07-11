import type { SceneObject } from '@/types';
import type { LivePositionPatch } from '@/services/firebaseClient';
import { ObjectContent } from '@/components/objects/ObjectContent';

interface Props {
  object: SceneObject;
  live?: LivePositionPatch;
}

/**
 * Чистая отрисовка объекта для Browser Source в OBS: без рамок, ручек и подписей.
 *
 * Если для объекта пришли "живые" координаты (live) — используем их вместо
 * базовых x/y/width/height/rotation, и добавляем короткий CSS transition,
 * чтобы движение между двумя полученными обновлениями выглядело плавным,
 * а не рывками/телепортацией.
 */
export function ViewObject({ object, live }: Props) {
  if (!object.visible) return null;

  const x = live?.x ?? object.x;
  const y = live?.y ?? object.y;
  const width = live?.width ?? object.width;
  const height = live?.height ?? object.height;
  const rotation = live?.rotation ?? object.rotation;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        transform: `rotate(${rotation}deg)`,
        zIndex: object.layer,
        transition: 'left 90ms linear, top 90ms linear, width 90ms linear, height 90ms linear, transform 90ms linear',
      }}
    >
      <ObjectContent object={object} />
    </div>
  );
}
