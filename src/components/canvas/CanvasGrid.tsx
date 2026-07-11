import { useMemo } from 'react';
import type { GridSettings, CanvasTransform } from '@/types';

interface Props {
  grid: GridSettings;
  transform: CanvasTransform;
}

/** Рисует бесконечную сетку через CSS background с учётом пана/зума. */
export function CanvasGrid({ grid, transform }: Props) {
  const style = useMemo(() => {
    if (!grid.visible) return { display: 'none' } as React.CSSProperties;
    const size = grid.size * transform.scale;
    const offsetX = transform.x % size;
    const offsetY = transform.y % size;
    return {
      backgroundImage: `
        linear-gradient(to right, ${hexToRgba(grid.color, grid.opacity)} 1px, transparent 1px),
        linear-gradient(to bottom, ${hexToRgba(grid.color, grid.opacity)} 1px, transparent 1px)
      `,
      backgroundSize: `${size}px ${size}px`,
      backgroundPosition: `${offsetX}px ${offsetY}px`,
    } as React.CSSProperties;
  }, [grid, transform]);

  return <div className="canvas-grid" style={style} />;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
