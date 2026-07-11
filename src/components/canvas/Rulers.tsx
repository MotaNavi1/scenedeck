import { useMemo } from 'react';
import type { CanvasTransform } from '@/types';

interface Props {
  transform: CanvasTransform;
}

/** Простые линейки с делениями, отражающие текущий масштаб/сдвиг канваса. */
export function Rulers({ transform }: Props) {
  const step = useMemo(() => niceStep(transform.scale), [transform.scale]);

  const hMarks = useMemo(() => buildMarks(transform.x, transform.scale, step, 2000), [transform.x, transform.scale, step]);
  const vMarks = useMemo(() => buildMarks(transform.y, transform.scale, step, 2000), [transform.y, transform.scale, step]);

  return (
    <>
      <div className="ruler-corner" />
      <div className="ruler-h">
        {hMarks.map((m) => (
          <span
            key={m.pos}
            style={{
              position: 'absolute',
              left: m.screen,
              top: 4,
              fontSize: 9,
              color: 'var(--text-faint)',
              borderLeft: '1px solid var(--border)',
              paddingLeft: 3,
              height: 16,
            }}
          >
            {m.pos}
          </span>
        ))}
      </div>
      <div className="ruler-v">
        {vMarks.map((m) => (
          <span
            key={m.pos}
            style={{
              position: 'absolute',
              top: m.screen,
              left: 2,
              fontSize: 9,
              color: 'var(--text-faint)',
              writingMode: 'vertical-rl',
              borderTop: '1px solid var(--border)',
            }}
          >
            {m.pos}
          </span>
        ))}
      </div>
    </>
  );
}

function niceStep(scale: number): number {
  const raw = 80 / scale;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / pow;
  const step = norm < 2 ? 1 : norm < 5 ? 2 : 5;
  return step * pow;
}

function buildMarks(offset: number, scale: number, step: number, range: number) {
  const marks: { pos: number; screen: number }[] = [];
  const start = Math.floor((-offset / scale - range) / step) * step;
  const end = -offset / scale + range;
  for (let v = start; v <= end; v += step) {
    marks.push({ pos: Math.round(v), screen: v * scale + offset });
  }
  return marks;
}
