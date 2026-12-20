import React, { useMemo } from 'react';

interface VisitQrPassProps {
  code: string;
}

/**
 * Generates a deterministic 21x21 QR-style verification matrix SVG from a pass string
 * so outpatient visit slips carry a scannable-style visual pass without external deps.
 */
export const VisitQrPass: React.FC<VisitQrPassProps> = ({ code }) => {
  const cells = useMemo(() => {
    const size = 21;
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing lines
    for (let i = 8; i < size - 8; i += 1) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Deterministic pseudo-random fill for remaining data modules
    let hash = 2166136261;
    for (let i = 0; i < code.length; i += 1) {
      hash ^= code.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const inFinderZone = (r: number, c: number) =>
      (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);

    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (inFinderZone(r, c) || r === 6 || c === 6) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 0) % 100 < 48;
      }
    }
    return grid;
  }, [code]);

  return (
    <div className="inline-flex flex-col items-center p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs">
      <svg
        viewBox="0 0 21 21"
        className="w-20 h-20"
        role="img"
        aria-label={`Verification pass matrix for ${code}`}
      >
        <rect width="21" height="21" fill="#ffffff" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0f172a" /> : null
          )
        )}
      </svg>
      <span className="mt-1.5 text-[10px] font-mono font-bold text-slate-700 tracking-wider">
        {code}
      </span>
    </div>
  );
};
