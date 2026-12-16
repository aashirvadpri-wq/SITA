import React from 'react';

interface DigitalQrBadgeProps {
  seed: string;
  size?: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const DigitalQrBadge: React.FC<DigitalQrBadgeProps> = ({ seed, size = 56 }) => {
  const grid = 9;
  const cells: boolean[][] = [];
  let state = hashSeed(seed || 'SITA');

  for (let r = 0; r < grid; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < grid; c++) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= grid - 3;
      const inBottomLeft = r >= grid - 3 && c < 3;

      if (inTopLeft || inTopRight || inBottomLeft) {
        const localR = r < 3 ? r : r - (grid - 3);
        const localC = c < 3 ? c : c - (grid - 3);
        const isBorder = localR === 0 || localR === 2 || localC === 0 || localC === 2;
        const isCenter = localR === 1 && localC === 1;
        row.push(isBorder || isCenter);
      } else {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        row.push((state & 3) !== 0);
      }
    }
    cells.push(row);
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className="bg-white p-1 border border-slate-200 rounded"
      aria-label="Digital verification matrix"
    >
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={0.92}
              height={0.92}
              rx={0.12}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
};
