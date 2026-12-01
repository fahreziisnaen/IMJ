import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { Truck } from '../../types';

interface DimensionAnnotationsProps {
  truck: Truck;
  visible?: boolean;
  theme?: 'studio' | 'night';
}

export const DimensionAnnotations: React.FC<DimensionAnnotationsProps> = ({
  truck,
  visible = true,
  theme = 'studio',
}) => {
  const length = truck.bed_length_mm / 1000;
  const width = truck.bed_width_mm / 1000;
  const height = truck.usable_loading_height_mm / 1000;

  const lineColor = theme === 'studio' ? '#1d4ed8' : '#38bdf8';
  const tickColor = theme === 'studio' ? '#64748b' : '#94a3b8';

  const lengthPoints = useMemo<[number, number, number][]>(
    () => [
      [0, -0.58, width + 0.55],
      [length, -0.58, width + 0.55],
    ],
    [length, width]
  );

  const widthPoints = useMemo<[number, number, number][]>(
    () => [
      [length + 0.55, -0.58, 0],
      [length + 0.55, -0.58, width],
    ],
    [length, width]
  );

  const heightPoints = useMemo<[number, number, number][]>(
    () => [
      [length + 0.3, 0, width + 0.3],
      [length + 0.3, height, width + 0.3],
    ],
    [length, width, height]
  );

  if (!visible) return null;

  const badgeClass =
    theme === 'studio'
      ? 'pointer-events-none select-none px-2 py-0.5 rounded-full bg-white/95 text-slate-800 border border-blue-200 shadow-md text-[10px] font-mono font-bold whitespace-nowrap flex items-center gap-1'
      : 'pointer-events-none select-none px-2 py-0.5 rounded-full bg-slate-900/90 text-white border border-slate-700 shadow-md text-[10px] font-mono font-bold whitespace-nowrap flex items-center gap-1';

  return (
    <group position={[-length / 2, 0, -width / 2]}>
      {/* 1. Bed Length Dimension */}
      <Line points={lengthPoints} color={lineColor} lineWidth={1.75} />
      <Line
        points={[
          [0, -0.68, width + 0.55],
          [0, -0.48, width + 0.55],
        ]}
        color={tickColor}
        lineWidth={1.2}
      />
      <Line
        points={[
          [length, -0.68, width + 0.55],
          [length, -0.48, width + 0.55],
        ]}
        color={tickColor}
        lineWidth={1.2}
      />
      <Html position={[length / 2, -0.58, width + 0.6]} center zIndexRange={[10, 0]}>
        <div className={badgeClass}>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
          <span>{truck.bed_length_mm.toLocaleString()} mm</span>
        </div>
      </Html>

      {/* 2. Bed Width Dimension */}
      <Line points={widthPoints} color={lineColor} lineWidth={1.75} />
      <Line
        points={[
          [length + 0.55, -0.68, 0],
          [length + 0.55, -0.48, 0],
        ]}
        color={tickColor}
        lineWidth={1.2}
      />
      <Line
        points={[
          [length + 0.55, -0.68, width],
          [length + 0.55, -0.48, width],
        ]}
        color={tickColor}
        lineWidth={1.2}
      />
      <Html position={[length + 0.65, -0.58, width / 2]} center zIndexRange={[10, 0]}>
        <div className={badgeClass}>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
          <span>{truck.bed_width_mm.toLocaleString()} mm</span>
        </div>
      </Html>

      {/* 3. Usable Loading Height Dimension */}
      <Line points={heightPoints} color={lineColor} lineWidth={1.75} />
      <Line
        points={[
          [length + 0.22, 0, width + 0.3],
          [length + 0.38, 0, width + 0.3],
        ]}
        color={tickColor}
        lineWidth={1.2}
      />
      <Line
        points={[
          [length + 0.22, height, width + 0.3],
          [length + 0.38, height, width + 0.3],
        ]}
        color={tickColor}
        lineWidth={1.2}
      />
      <Html position={[length + 0.42, height / 2, width + 0.35]} center zIndexRange={[10, 0]}>
        <div className={badgeClass}>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
          <span>{truck.usable_loading_height_mm.toLocaleString()} mm</span>
        </div>
      </Html>
    </group>
  );
};
