import { useEffect, useId, useMemo, useRef, useState } from 'react';

export type PixelForestProps = {
  className?: string | undefined;
  dark?: boolean | undefined;
};

export type TreeColors = {
  outline: string;
  light: string;
  mid: string;
  dark: string;
  shadow: string;
  trunk: string;
  trunkLight: string;
};

export type TreePlacement = {
  x: number;
  y: number;
  scale?: number | undefined;
};

type BannerTree = {
  x: number;
  scale: number;
  flip: boolean;
};

type BannerIslands = {
  leftWidth: number;
  rightWidth: number;
};

export type PixelBirdVariant = 'seagull' | 'parrot' | 'bluebird';

export type BirdColors = {
  outline: string;
  body: string;
  bodyHighlight: string;
  wing: string;
  wingHighlight: string;
  wingTip: string;
  beak: string;
  eye: string;
};

export type PixelBirdProps = {
  className?: string | undefined;
  variant?: PixelBirdVariant | undefined;
  flip?: boolean | undefined;
};

export type PixelPalmTreeProps = {
  className?: string | undefined;
  flip?: boolean | undefined;
};

export type PixelGameBackgroundProps = {
  className?: string | undefined;
  dark?: boolean | undefined;
};

export type PixelPalmBannerProps = {
  className?: string | undefined;
  dark?: boolean | undefined;
};

export type PixelCloudProps = {
  className?: string | undefined;
  dark?: boolean | undefined;
};

export type PixelCrescentMoonProps = {
  className?: string | undefined;
  starField?: boolean | undefined;
  x?: number | undefined;
  y?: number | undefined;
  width?: number | undefined;
  height?: number | undefined;
};

export type PixelLoadingSceneryProps = {
  className?: string | undefined;
};

const CANOPY_ROWS = [
  { y: 1, x: 11, width: 2, tone: 'light' },
  { y: 3, x: 10, width: 4, tone: 'light' },
  { y: 5, x: 9, width: 6, tone: 'mid' },
  { y: 7, x: 8, width: 8, tone: 'mid' },
  { y: 9, x: 7, width: 10, tone: 'dark' },
  { y: 11, x: 6, width: 12, tone: 'dark' },
  { y: 13, x: 5, width: 14, tone: 'shadow' },
  { y: 15, x: 6, width: 12, tone: 'shadow' },
] as const;

const TREE_PLACEMENTS: TreePlacement[] = [
  { x: 4, y: 4 },
  { x: 30, y: 8, scale: 0.85 },
  { x: 58, y: 2 },
  { x: 92, y: 10, scale: 0.8 },
  { x: 120, y: 4 },
  { x: 145, y: 11, scale: 0.75 },
];

const createBannerRandom = (seed: number): (() => number) => {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
};

const getBannerIslands = (width: number): BannerIslands => ({
  leftWidth: Math.max(54, Math.min(180, Math.round(width * 0.32))),
  rightWidth: Math.max(50, Math.min(165, Math.round(width * 0.29))),
});

const getBannerTrees = (
  width: number,
  seed: number,
  islands: BannerIslands
): BannerTree[] => {
  const random = createBannerRandom(seed + Math.round(width * 7));
  const count = Math.max(2, Math.min(4, Math.round(width / 150)));

  return Array.from({ length: count }, (_, index) => {
    const onLeft = index % 2 === 0;
    const sideCount = onLeft ? Math.ceil(count / 2) : Math.floor(count / 2);
    const sideIndex = Math.floor(index / 2);
    const islandWidth = onLeft ? islands.leftWidth : islands.rightWidth;
    const start = onLeft ? 4 : width - islands.rightWidth + 4;
    const span = Math.max(4, islandWidth - 52);
    const slot = span / Math.max(1, sideCount);
    const x = Math.round(
      start + sideIndex * slot + random() * Math.max(1, slot - 8)
    );

    return {
      x: Math.min(x, Math.max(0, width - 52)),
      scale: 0.36 + random() * 0.1,
      flip: random() > 0.5,
    };
  });
};

const LIGHT_COLORS: TreeColors = {
  outline: '#090d16',
  light: '#4ade80',
  mid: '#22c55e',
  dark: '#16a34a',
  shadow: '#15803d',
  trunk: '#92400e',
  trunkLight: '#b45309',
};

const DARK_COLORS: TreeColors = {
  outline: '#020617',
  light: '#047857',
  mid: '#065f46',
  dark: '#064e3b',
  shadow: '#022c22',
  trunk: '#451a03',
  trunkLight: '#78350f',
};

type CloudTone = 'highlight' | 'top' | 'mid' | 'shadow';
type CloudColors = Record<CloudTone | 'outline', string>;
type CloudSegment = { x: number; width: number };
type CloudRow = { y: number; segments: CloudSegment[]; tone: CloudTone };

const CLOUD_ROWS: CloudRow[] = [
  { y: 4, segments: [{ x: 26, width: 8 }, { x: 42, width: 8 }], tone: 'highlight' },
  { y: 6, segments: [{ x: 22, width: 14 }, { x: 38, width: 14 }], tone: 'highlight' },
  { y: 8, segments: [{ x: 18, width: 30 }], tone: 'top' },
  { y: 10, segments: [{ x: 14, width: 36 }], tone: 'top' },
  { y: 12, segments: [{ x: 10, width: 44 }], tone: 'top' },
  { y: 14, segments: [{ x: 6, width: 52 }], tone: 'mid' },
  { y: 16, segments: [{ x: 4, width: 56 }], tone: 'mid' },
  { y: 18, segments: [{ x: 4, width: 56 }], tone: 'shadow' },
  { y: 20, segments: [{ x: 8, width: 48 }], tone: 'shadow' },
  { y: 22, segments: [{ x: 14, width: 36 }], tone: 'shadow' },
];

const LIGHT_CLOUD_COLORS: CloudColors = {
  outline: '#475569',
  highlight: '#ffffff',
  top: '#f8fafc',
  mid: '#e2e8f0',
  shadow: '#cbd5e1',
};

const DARK_CLOUD_COLORS: CloudColors = {
  outline: '#020617',
  highlight: '#64748b',
  top: '#475569',
  mid: '#334155',
  shadow: '#1e293b',
};

const BIRD_PALETTES: Record<PixelBirdVariant, BirdColors> = {
  seagull: {
    outline: '#090d16',
    body: '#ffffff',
    bodyHighlight: '#f1f5f9',
    wing: '#94a3b8',
    wingHighlight: '#e2e8f0',
    wingTip: '#334155',
    beak: '#f59e0b',
    eye: '#090d16',
  },
  parrot: {
    outline: '#090d16',
    body: '#ef4444',
    bodyHighlight: '#f87171',
    wing: '#2563eb',
    wingHighlight: '#fbbf24',
    wingTip: '#1e3a8a',
    beak: '#fef08a',
    eye: '#090d16',
  },
  bluebird: {
    outline: '#090d16',
    body: '#0284c7',
    bodyHighlight: '#38bdf8',
    wing: '#06b6d4',
    wingHighlight: '#a5f3fc',
    wingTip: '#0e7490',
    beak: '#fbbf24',
    eye: '#090d16',
  },
};

const PixelCloudGlyph = ({ x, y, scale = 1, dark = false }: { x: number; y: number; scale?: number; dark?: boolean }) => {
  const colors = dark ? DARK_CLOUD_COLORS : LIGHT_CLOUD_COLORS;

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {CLOUD_ROWS.flatMap((row) =>
        row.segments.map((segment) => (
          <rect
            key={`outline-${row.y}-${segment.x}`}
            x={segment.x - 1}
            y={row.y - 1}
            width={segment.width + 2}
            height="4"
            fill={colors.outline}
          />
        ))
      )}
      {CLOUD_ROWS.flatMap((row) =>
        row.segments.map((segment) => (
          <rect
            key={`fill-${row.y}-${segment.x}`}
            x={segment.x}
            y={row.y}
            width={segment.width}
            height="2"
            fill={colors[row.tone]}
          />
        ))
      )}
      <rect x="28" y="6" width="6" height="2" fill={colors.highlight} />
      <rect x="44" y="6" width="6" height="2" fill={colors.highlight} />
      <rect x="20" y="10" width="8" height="2" fill={colors.highlight} />
      <rect x="10" y="18" width="12" height="2" fill={colors.shadow} />
      <rect x="38" y="20" width="12" height="2" fill={colors.shadow} />
    </g>
  );
};

export const PixelCloud = ({ className, dark = false }: PixelCloudProps) => (
  <div className={`pixel-art pointer-events-none select-none inline-block ${className ?? ''}`}>
    <svg
      viewBox="0 0 64 28"
      shapeRendering="crispEdges"
      className="h-full w-full overflow-visible"
    >
      <PixelCloudGlyph x={0} y={0} dark={dark} />
    </svg>
  </div>
);

const CRESCENT_OUTER_ROWS = [
  { x: 8, y: 4, width: 12, height: 3 },
  { x: 5, y: 7, width: 18, height: 3 },
  { x: 4, y: 10, width: 20, height: 8 },
  { x: 5, y: 18, width: 18, height: 3 },
  { x: 8, y: 21, width: 12, height: 3 },
];

const CRESCENT_CUTOUT_ROWS = [
  { x: 13, y: 6, width: 12, height: 3 },
  { x: 10, y: 9, width: 18, height: 3 },
  { x: 9, y: 12, width: 20, height: 8 },
  { x: 10, y: 20, width: 18, height: 3 },
  { x: 13, y: 23, width: 12, height: 3 },
];

export const PixelCrescentMoon = ({
  className,
  starField = false,
  x,
  y,
  width,
  height,
}: PixelCrescentMoonProps) => {
  const rawId = useId();
  const maskId = `crescent-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      viewBox="0 0 28 28"
      shapeRendering="crispEdges"
      className={className}
      x={x}
      y={y}
      width={width}
      height={height}
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="28" height="28">
          <rect x="0" y="0" width="28" height="28" fill="#000000" />
          {CRESCENT_OUTER_ROWS.map((row) => (
            <rect
              key={`outer-${row.y}`}
              x={row.x}
              y={row.y}
              width={row.width}
              height={row.height}
              fill="#ffffff"
            />
          ))}
          {CRESCENT_CUTOUT_ROWS.map((row) => (
            <rect
              key={`cutout-${row.y}`}
              x={row.x}
              y={row.y}
              width={row.width}
              height={row.height}
              fill="#000000"
            />
          ))}
        </mask>
      </defs>

      {starField && (
        <g fill="#fef3c7">
          <rect x="1" y="4" width="2" height="2" />
          <rect x="24" y="7" width="2" height="2" />
          <rect x="3" y="21" width="2" height="2" />
          <rect x="21" y="24" width="2" height="2" />
        </g>
      )}

      <g mask={`url(#${maskId})`}>
        {CRESCENT_OUTER_ROWS.map((row) => (
          <rect
            key={`moon-${row.y}`}
            x={row.x}
            y={row.y}
            width={row.width}
            height={row.height}
            fill="#fde68a"
          />
        ))}
        <rect x="7" y="10" width="4" height="5" fill="#fffbeb" />
        <rect x="6" y="16" width="3" height="3" fill="#fbbf24" />
      </g>
    </svg>
  );
};

const PixelMoon = () => (
  <div className="absolute top-4 right-6 sm:right-16 md:right-28 opacity-90 pointer-events-none celestial-float">
    <PixelCrescentMoon starField className="w-12 h-12 sm:w-16 sm:h-16" />
  </div>
);

const PixelTreeShape = ({
  placement,
  colors,
}: {
  placement: TreePlacement;
  colors: TreeColors;
}) => {
  const scale = placement.scale ?? 1;

  return (
    <g transform={`translate(${placement.x} ${placement.y}) scale(${scale})`}>
      <rect x="10" y="17" width="4" height="13" fill={colors.outline} />
      <rect x="11" y="18" width="2" height="11" fill={colors.trunk} />
      <rect x="11" y="18" width="1" height="11" fill={colors.trunkLight} />
      {CANOPY_ROWS.map((row) => (
        <g key={row.y}>
          <rect
            x={row.x - 1}
            y={row.y - 1}
            width={row.width + 2}
            height="3"
            fill={colors.outline}
          />
          <rect
            x={row.x}
            y={row.y}
            width={row.width}
            height="2"
            fill={colors[row.tone]}
          />
        </g>
      ))}
    </g>
  );
};

export const PixelForest = ({ className, dark = false }: PixelForestProps) => {
  const colors = dark ? DARK_COLORS : LIGHT_COLORS;
  const sky = dark ? '#071426' : '#dbeafe';
  const ground = dark ? '#0f3d2e' : '#86efac';
  const grass = dark ? '#064e3b' : '#22c55e';
  const flower = dark ? '#fcd34d' : '#fbbf24';

  return (
    <div
      aria-hidden="true"
      className={`pixel-art pointer-events-none overflow-hidden ${className ?? ''}`}
      style={{ backgroundColor: sky }}
    >
      <svg
        viewBox="0 0 160 40"
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="crispEdges"
        className="h-full w-full"
      >
        <rect x="0" y="0" width="160" height="40" fill={sky} />
        <PixelCloudGlyph x={8} y={2} scale={0.62} dark={dark} />
        <PixelCloudGlyph x={94} y={4} scale={0.52} dark={dark} />
        {TREE_PLACEMENTS.map((placement) => (
          <PixelTreeShape
            key={`${placement.x}-${placement.y}`}
            placement={placement}
            colors={colors}
          />
        ))}
        <rect x="0" y="34" width="160" height="6" fill={ground} />
        <rect x="0" y="37" width="160" height="3" fill={grass} />
        <g fill={flower}>
          <rect x="26" y="32" width="2" height="2" />
          <rect x="84" y="33" width="2" height="2" />
          <rect x="138" y="32" width="2" height="2" />
        </g>
      </svg>
    </div>
  );
};

export const PixelBird = ({
  className,
  variant = 'seagull',
  flip = false,
}: PixelBirdProps) => {
  const colors = BIRD_PALETTES[variant];

  return (
    <div className={`pixel-art pointer-events-none select-none inline-block ${className ?? ''}`}>
      <svg
        viewBox="0 0 24 18"
        shapeRendering="crispEdges"
        className="h-full w-full overflow-visible"
      >
        <g transform={flip ? 'translate(24, 0) scale(-1, 1)' : undefined}>
          <rect x="13" y="3" width="7" height="7" fill={colors.outline} />
          <rect x="6" y="5" width="10" height="7" fill={colors.outline} />
          <rect x="2" y="6" width="6" height="4" fill={colors.outline} />
          <rect x="19" y="5" width="4" height="4" fill={colors.outline} />

          <rect x="14" y="4" width="5" height="5" fill={colors.body} />
          <rect x="15" y="4" width="3" height="2" fill={colors.bodyHighlight} />
          <rect x="7" y="6" width="8" height="5" fill={colors.body} />
          <rect x="8" y="6" width="6" height="2" fill={colors.bodyHighlight} />

          <rect x="3" y="7" width="4" height="2" fill={colors.wingTip} />
          <rect x="1" y="8" width="3" height="2" fill={colors.wingTip} />

          <rect x="16" y="5" width="2" height="2" fill={colors.eye} />
          <rect x="16" y="5" width="1" height="1" fill="#ffffff" />

          <rect x="20" y="6" width="3" height="2" fill={colors.beak} />

          <g className="pixel-bird-wing-up">
            <rect x="7" y="1" width="7" height="6" fill={colors.outline} />
            <rect x="6" y="0" width="5" height="4" fill={colors.outline} />
            <rect x="8" y="2" width="5" height="4" fill={colors.wing} />
            <rect x="9" y="2" width="3" height="2" fill={colors.wingHighlight} />
            <rect x="7" y="1" width="3" height="2" fill={colors.wingTip} />
          </g>

          <g className="pixel-bird-wing-down">
            <rect x="7" y="8" width="7" height="6" fill={colors.outline} />
            <rect x="6" y="11" width="5" height="4" fill={colors.outline} />
            <rect x="8" y="9" width="5" height="4" fill={colors.wing} />
            <rect x="9" y="10" width="3" height="2" fill={colors.wingHighlight} />
            <rect x="7" y="13" width="3" height="2" fill={colors.wingTip} />
          </g>
        </g>
      </svg>
    </div>
  );
};

export const PixelPalmTree = ({
  className,
  flip = false,
}: PixelPalmTreeProps) => {
  return (
    <div className={`pixel-art pointer-events-none select-none inline-block ${className ?? ''}`}>
      <svg
        viewBox="0 0 80 96"
        shapeRendering="crispEdges"
        className="h-full w-full overflow-visible"
      >
        <g transform={flip ? 'translate(80, 0) scale(-1, 1)' : undefined}>
          <rect x="24" y="88" width="30" height="6" fill="#090d16" />
          <rect x="25" y="89" width="28" height="4" fill="#fbbf24" />
          <rect x="27" y="89" width="14" height="2" fill="#fef08a" />
          <rect x="28" y="91" width="20" height="2" fill="#d97706" />

          <rect x="35" y="80" width="11" height="9" fill="#090d16" />
          <rect x="36" y="81" width="9" height="7" fill="#78350f" />
          <rect x="37" y="81" width="3" height="6" fill="#b45309" />
          <rect x="42" y="82" width="2" height="6" fill="#451a03" />

          <rect x="34" y="71" width="11" height="10" fill="#090d16" />
          <rect x="35" y="72" width="9" height="8" fill="#78350f" />
          <rect x="36" y="72" width="3" height="7" fill="#b45309" />
          <rect x="41" y="73" width="2" height="7" fill="#451a03" />

          <rect x="33" y="61" width="11" height="11" fill="#090d16" />
          <rect x="34" y="62" width="9" height="9" fill="#78350f" />
          <rect x="35" y="62" width="3" height="8" fill="#b45309" />
          <rect x="40" y="63" width="2" height="8" fill="#451a03" />

          <rect x="32" y="51" width="11" height="11" fill="#090d16" />
          <rect x="33" y="52" width="9" height="9" fill="#78350f" />
          <rect x="34" y="52" width="3" height="8" fill="#b45309" />
          <rect x="39" y="53" width="2" height="8" fill="#451a03" />

          <rect x="32" y="41" width="11" height="11" fill="#090d16" />
          <rect x="33" y="42" width="9" height="9" fill="#78350f" />
          <rect x="34" y="42" width="3" height="8" fill="#b45309" />
          <rect x="39" y="43" width="2" height="8" fill="#451a03" />

          <rect x="33" y="32" width="10" height="10" fill="#090d16" />
          <rect x="34" y="33" width="8" height="8" fill="#78350f" />
          <rect x="35" y="33" width="3" height="7" fill="#b45309" />

          <g>
            <rect x="29" y="35" width="7" height="7" fill="#090d16" />
            <rect x="30" y="36" width="5" height="5" fill="#582900" />
            <rect x="31" y="36" width="2" height="2" fill="#92400e" />

            <rect x="38" y="35" width="7" height="7" fill="#090d16" />
            <rect x="39" y="36" width="5" height="5" fill="#582900" />
            <rect x="40" y="36" width="2" height="2" fill="#92400e" />

            <rect x="34" y="40" width="7" height="7" fill="#090d16" />
            <rect x="35" y="41" width="5" height="5" fill="#451a03" />
            <rect x="36" y="41" width="2" height="2" fill="#78350f" />
          </g>

          <g>
            <rect x="34" y="2" width="8" height="6" fill="#090d16" />
            <rect x="35" y="3" width="6" height="4" fill="#86efac" />
            <rect x="33" y="7" width="10" height="8" fill="#090d16" />
            <rect x="34" y="8" width="8" height="6" fill="#4ade80" />
            <rect x="32" y="14" width="12" height="8" fill="#090d16" />
            <rect x="33" y="15" width="10" height="6" fill="#22c55e" />
            <rect x="32" y="21" width="12" height="8" fill="#090d16" />
            <rect x="33" y="22" width="10" height="6" fill="#16a34a" />

            <rect x="24" y="10" width="10" height="8" fill="#090d16" />
            <rect x="25" y="11" width="8" height="6" fill="#4ade80" />
            <rect x="17" y="13" width="9" height="7" fill="#090d16" />
            <rect x="18" y="14" width="7" height="5" fill="#22c55e" />
            <rect x="10" y="17" width="9" height="7" fill="#090d16" />
            <rect x="11" y="18" width="7" height="5" fill="#4ade80" />
            <rect x="5" y="22" width="7" height="7" fill="#090d16" />
            <rect x="6" y="23" width="5" height="5" fill="#22c55e" />
            <rect x="2" y="28" width="5" height="7" fill="#090d16" />
            <rect x="3" y="29" width="3" height="5" fill="#16a34a" />

            <rect x="42" y="10" width="10" height="8" fill="#090d16" />
            <rect x="43" y="11" width="8" height="6" fill="#4ade80" />
            <rect x="50" y="13" width="9" height="7" fill="#090d16" />
            <rect x="51" y="14" width="7" height="5" fill="#22c55e" />
            <rect x="57" y="17" width="9" height="7" fill="#090d16" />
            <rect x="58" y="18" width="7" height="5" fill="#4ade80" />
            <rect x="64" y="22" width="7" height="7" fill="#090d16" />
            <rect x="65" y="23" width="5" height="5" fill="#22c55e" />
            <rect x="69" y="28" width="5" height="7" fill="#090d16" />
            <rect x="70" y="29" width="3" height="5" fill="#16a34a" />

            <rect x="23" y="27" width="10" height="8" fill="#090d16" />
            <rect x="24" y="28" width="8" height="6" fill="#16a34a" />
            <rect x="15" y="30" width="10" height="8" fill="#090d16" />
            <rect x="16" y="31" width="8" height="6" fill="#22c55e" />
            <rect x="8" y="35" width="9" height="8" fill="#090d16" />
            <rect x="9" y="36" width="7" height="6" fill="#16a34a" />
            <rect x="2" y="41" width="8" height="8" fill="#090d16" />
            <rect x="3" y="42" width="6" height="6" fill="#15803d" />
            <rect x="0" y="48" width="5" height="7" fill="#090d16" />
            <rect x="1" y="49" width="3" height="5" fill="#14532d" />

            <rect x="43" y="27" width="10" height="8" fill="#090d16" />
            <rect x="44" y="28" width="8" height="6" fill="#16a34a" />
            <rect x="51" y="30" width="10" height="8" fill="#090d16" />
            <rect x="52" y="31" width="8" height="6" fill="#22c55e" />
            <rect x="59" y="35" width="9" height="8" fill="#090d16" />
            <rect x="60" y="36" width="7" height="6" fill="#16a34a" />
            <rect x="66" y="41" width="8" height="8" fill="#090d16" />
            <rect x="67" y="42" width="6" height="6" fill="#15803d" />
            <rect x="71" y="48" width="5" height="7" fill="#090d16" />
            <rect x="72" y="49" width="3" height="5" fill="#14532d" />

            <rect x="30" y="26" width="16" height="8" fill="#090d16" />
            <rect x="31" y="27" width="14" height="6" fill="#15803d" />
            <rect x="33" y="28" width="10" height="2" fill="#22c55e" />
          </g>
        </g>
      </svg>
    </div>
  );
};

export const PixelPalmBanner = ({
  className,
  dark = false,
}: PixelPalmBannerProps) => {
  const bannerRef = useRef<HTMLDivElement>(null);
  const [viewWidth, setViewWidth] = useState(200);
  const id = useId();

  const seed = useMemo(() => {
    let value = 2166136261;
    for (const char of id) {
      value = Math.imul(value ^ char.charCodeAt(0), 16777619);
    }
    return value >>> 0;
  }, [id]);

  useEffect(() => {
    const node = bannerRef.current;
    if (!node) return;

    const updateWidth = () => {
      const width = node.clientWidth;
      const height = node.clientHeight;
      if (width <= 0 || height <= 0) return;
      setViewWidth(Math.max(200, Math.round((48 * width) / height)));
    };

    updateWidth();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const islands = useMemo(() => getBannerIslands(viewWidth), [viewWidth]);
  const trees = useMemo(
    () => getBannerTrees(viewWidth, seed, islands),
    [viewWidth, seed, islands]
  );
  const celestialX = Math.max(158, viewWidth - 20);
  const firstCloudX = Math.max(8, Math.round(viewWidth * 0.06));
  const secondCloudX = Math.round(viewWidth * 0.52);

  const leftCurve = `M 0 38 C ${Math.round(islands.leftWidth * 0.3)} 33, ${Math.round(
    islands.leftWidth * 0.7
  )} 35, ${Math.round(islands.leftWidth * 0.92)} 40 C ${islands.leftWidth + 4} 43, ${
    islands.leftWidth - 3
  } 48, ${islands.leftWidth - 14} 48`;
  const leftBasePath = `${leftCurve} L 0 48 Z`;
  const leftTopPath = `M 0 39 C ${Math.round(islands.leftWidth * 0.3)} 35, ${Math.round(
    islands.leftWidth * 0.7
  )} 36, ${Math.round(islands.leftWidth * 0.9)} 41 C ${islands.leftWidth + 2} 44, ${
    islands.leftWidth - 4
  } 47, ${islands.leftWidth - 14} 47 L 0 47 Z`;

  const rightCurve = `M ${viewWidth} 37 C ${
    viewWidth - Math.round(islands.rightWidth * 0.3)
  } 32, ${viewWidth - Math.round(islands.rightWidth * 0.7)} 34, ${
    viewWidth - Math.round(islands.rightWidth * 0.92)
  } 39 C ${viewWidth - islands.rightWidth - 4} 42, ${
    viewWidth - islands.rightWidth + 3
  } 48, ${viewWidth - islands.rightWidth + 14} 48`;
  const rightBasePath = `${rightCurve} L ${viewWidth} 48 Z`;
  const rightTopPath = `M ${viewWidth} 38 C ${
    viewWidth - Math.round(islands.rightWidth * 0.3)
  } 34, ${viewWidth - Math.round(islands.rightWidth * 0.7)} 35, ${
    viewWidth - Math.round(islands.rightWidth * 0.9)
  } 40 C ${viewWidth - islands.rightWidth - 2} 43, ${
    viewWidth - islands.rightWidth + 4
  } 47, ${viewWidth - islands.rightWidth + 14} 47 L ${viewWidth} 47 Z`;

  const sky = dark ? '#071426' : '#dbeafe';
  const ground = dark ? '#78350f' : '#fde68a';
  const grass = dark ? '#064e3b' : '#22c55e';
  const sandDark = dark ? '#451a03' : '#f59e0b';
  const water = dark ? '#0c4a6e' : '#7dd3fc';
  const waterLight = dark ? '#155e75' : '#bae6fd';
  const waterDark = dark ? '#082f49' : '#38bdf8';

  return (
    <div
      ref={bannerRef}
      aria-hidden="true"
      className={`pixel-art pointer-events-none relative overflow-hidden select-none ${className ?? ''}`}
      style={{ backgroundColor: sky }}
    >
      <svg
        viewBox={`0 0 ${viewWidth} 48`}
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="crispEdges"
        className="h-full w-full"
      >
        <rect x="0" y="0" width={viewWidth} height="48" fill={sky} />

        {dark ? (
          <>
            <rect x={celestialX - 8} y="5" width="2" height="2" fill="#e2e8f0" />
            <rect x={viewWidth - 4} y="10" width="2" height="2" fill="#fef3c7" />
            <rect x={celestialX - 2} y="15" width="2" height="2" fill="#e2e8f0" />
            <PixelCrescentMoon
              x={celestialX - 2}
              y={2}
              width={16}
              height={16}
              className="celestial-float-banner"
            />
          </>
        ) : (
          <g className="celestial-float-banner">
            <rect x={celestialX} y="4" width="10" height="10" fill="#f59e0b" />
            <rect x={celestialX + 2} y="6" width="6" height="6" fill="#fef08a" />
          </g>
        )}

        <g opacity={dark ? 0.22 : 0.4}>
          <g>
            <PixelCloudGlyph x={0} y={1} scale={0.55} dark={dark} />
            <animateTransform
              attributeName="transform"
              type="translate"
              from="-70 0"
              to={`${viewWidth + 70} 0`}
              dur="24s"
              repeatCount="indefinite"
            />
          </g>
          <g>
            <PixelCloudGlyph x={0} y={7} scale={0.42} dark={dark} />
            <animateTransform
              attributeName="transform"
              type="translate"
              from="-50 0"
              to={`${viewWidth + 50} 0`}
              dur="34s"
              begin="-11s"
              repeatCount="indefinite"
            />
          </g>
          <g>
            <PixelCloudGlyph x={0} y={3} scale={0.34} dark={dark} />
            <animateTransform
              attributeName="transform"
              type="translate"
              from="-40 0"
              to={`${viewWidth + 40} 0`}
              dur="41s"
              begin="-24s"
              repeatCount="indefinite"
            />
          </g>
        </g>

        <PixelCloudGlyph x={firstCloudX} y={2} scale={0.72} dark={dark} />
        <PixelCloudGlyph x={secondCloudX} y={4} scale={0.6} dark={dark} />

        <rect x="0" y="36" width={viewWidth} height="12" fill={water} />
        <rect x="0" y="36" width={viewWidth} height="2" fill={waterLight} />
        <g fill={waterDark}>
          <rect x={Math.round(islands.leftWidth + 10)} y="41" width="12" height="1" />
          <rect x={Math.round(islands.leftWidth + 34)} y="45" width="18" height="1" />
          <rect
            x={Math.round(viewWidth - islands.rightWidth - 26)}
            y="42"
            width="14"
            height="1"
          />
          <rect
            x={Math.round(viewWidth - islands.rightWidth - 48)}
            y="46"
            width="20"
            height="1"
          />
        </g>

        <path d={leftBasePath} fill={sandDark} />
        <path d={leftTopPath} fill={ground} />
        <path d={leftCurve} fill="none" stroke={grass} strokeWidth="2" />
        <path d={rightBasePath} fill={sandDark} />
        <path d={rightTopPath} fill={ground} />
        <path d={rightCurve} fill="none" stroke={grass} strokeWidth="2" />

        <g className={dark ? 'night-scenery' : undefined}>
          {trees.map((tree, index) => (
            <g
              key={`${index}-${tree.x}`}
              transform={`translate(${tree.x}, 2) scale(${tree.scale})`}
            >
              <g
                className="banner-tree-sway"
                style={{ animationDelay: `${index * -0.7}s` }}
              >
                <g transform="rotate(-8 40 94)">
                  <PixelPalmTreeShape />
                </g>
                <g transform="translate(28, 18) scale(0.8) rotate(9 40 94)">
                  <PixelPalmTreeShape flip={tree.flip} />
                </g>
              </g>
            </g>
          ))}
        </g>
      </svg>

      {!dark && (
        <>
          <div
            className="absolute top-2 left-0 pointer-events-none"
            style={{ animation: 'bird-fly-banner 16s linear infinite' }}
          >
            <div
              className="h-4 w-6"
              style={{ animation: 'bird-flight-bob 1.8s ease-in-out infinite' }}
            >
              <PixelBird variant="seagull" className="h-full w-full" />
            </div>
          </div>

          <div
            className="absolute top-5 left-0 pointer-events-none"
            style={{ animation: 'bird-fly-banner 22s linear infinite 5s' }}
          >
            <div
              className="h-3.5 w-5"
              style={{ animation: 'bird-flight-bob 2.2s ease-in-out infinite' }}
            >
              <PixelBird variant="bluebird" className="h-full w-full" />
            </div>
          </div>

          <div
            className="absolute top-3 left-0 pointer-events-none"
            style={{ animation: 'bird-fly-banner 19s linear infinite 10s' }}
          >
            <div
              className="h-4 w-5"
              style={{ animation: 'bird-flight-bob 1.5s ease-in-out infinite' }}
            >
              <PixelBird variant="parrot" className="h-full w-full" />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export const PixelLoadingScenery = ({ className }: PixelLoadingSceneryProps) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className ?? ''}`}
  >
    <div className="absolute inset-0 bg-gradient-to-b from-[#020617] via-[#071426] to-[#0f2138]" />

    <svg
      viewBox="0 0 200 120"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <g fill="#e2e8f0">
        <rect x="12" y="10" width="2" height="2" />
        <rect x="42" y="7" width="2" height="2" />
        <rect x="64" y="18" width="2" height="2" />
        <rect x="104" y="9" width="2" height="2" />
        <rect x="124" y="20" width="2" height="2" />
        <rect x="150" y="12" width="2" height="2" />
        <rect x="188" y="18" width="2" height="2" />
      </g>

      <PixelCrescentMoon
        x={164}
        y={7}
        width={24}
        height={24}
        className="celestial-float-banner"
      />

      <PixelCloudGlyph x={10} y={14} scale={0.9} dark />
      <PixelCloudGlyph x={84} y={24} scale={0.72} dark />
      <PixelCloudGlyph x={136} y={8} scale={0.6} dark />

      <rect x="0" y="76" width="200" height="24" fill="#0c4a6e" />
      <rect x="0" y="76" width="200" height="3" fill="#38bdf8" opacity="0.65" />
      <rect x="0" y="86" width="200" height="2" fill="#0369a1" />
      <rect x="0" y="94" width="200" height="6" fill="#082f49" />
      <g className="loading-waves" fill="#7dd3fc" opacity="0.7">
        <rect x="8" y="81" width="18" height="2" />
        <rect x="48" y="84" width="14" height="2" />
        <rect x="88" y="80" width="20" height="2" />
        <rect x="130" y="85" width="16" height="2" />
        <rect x="168" y="82" width="22" height="2" />
        <rect x="26" y="91" width="12" height="2" />
        <rect x="108" y="91" width="18" height="2" />
      </g>

      <rect x="0" y="100" width="200" height="20" fill="#78350f" />
      <rect x="0" y="100" width="200" height="4" fill="#fbbf24" />
      <rect x="0" y="104" width="200" height="3" fill="#d97706" />
      <rect x="0" y="110" width="200" height="2" fill="#451a03" />

      <g transform="translate(0 54) scale(0.48)">
        <PixelPalmTreeShape />
      </g>
      <g transform="translate(164 52) scale(0.48)">
        <PixelPalmTreeShape flip />
      </g>
      <g transform="translate(40 64) scale(0.3)">
        <PixelPalmTreeShape flip />
      </g>
      <g transform="translate(132 66) scale(0.28)">
        <PixelPalmTreeShape />
      </g>
    </svg>
  </div>
);

export const PixelGameBackground = ({
  className,
  dark = false,
}: PixelGameBackgroundProps) => {
  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none overflow-hidden select-none z-0 ${className ?? ''}`}
    >
      <div
        className={`absolute inset-0 ${
          dark
            ? 'bg-gradient-to-b from-[#020617] via-[#071426] to-[#0b1220]'
            : 'bg-gradient-to-b from-[#e0f2fe]/50 via-[#faf8f5]/80 to-[#faf8f5]'
        }`}
      />

      {dark ? (
        <PixelMoon />
      ) : (
        <div className="absolute top-4 right-6 sm:right-16 md:right-28 opacity-80 pointer-events-none celestial-float">
          <svg viewBox="0 0 28 28" shapeRendering="crispEdges" className="w-12 h-12 sm:w-16 sm:h-16">
            <rect x="11" y="0" width="6" height="3" fill="#f59e0b" />
            <rect x="11" y="25" width="6" height="3" fill="#f59e0b" />
            <rect x="0" y="11" width="3" height="6" fill="#f59e0b" />
            <rect x="25" y="11" width="3" height="6" fill="#f59e0b" />
            <rect x="3" y="3" width="4" height="4" fill="#fbbf24" />
            <rect x="21" y="3" width="4" height="4" fill="#fbbf24" />
            <rect x="3" y="21" width="4" height="4" fill="#fbbf24" />
            <rect x="21" y="21" width="4" height="4" fill="#fbbf24" />

            <rect x="5" y="5" width="18" height="18" fill="#f59e0b" />
            <rect x="7" y="7" width="14" height="14" fill="#fbbf24" />
            <rect x="9" y="9" width="10" height="10" fill="#fef08a" />
            <rect x="11" y="11" width="6" height="6" fill="#ffffff" />
          </svg>
        </div>
      )}

      <div
        className="absolute top-8 left-0 opacity-80 pointer-events-none"
        style={{ animation: 'cloud-drift-1 95s linear infinite' }}
      >
        <PixelCloud className="w-36 sm:w-48 h-10" dark={dark} />
      </div>

      <div
        className="absolute top-20 left-0 opacity-70 pointer-events-none"
        style={{ animation: 'cloud-drift-2 130s linear infinite 25s' }}
      >
        <PixelCloud className="w-28 sm:w-36 h-8" dark={dark} />
      </div>

      <div
        className="absolute top-14 left-0 opacity-55 pointer-events-none"
        style={{ animation: 'cloud-drift-2 110s linear infinite 48s' }}
      >
        <PixelCloud className="w-24 sm:w-32 h-7" dark={dark} />
      </div>

      {!dark && (
        <>
          <div
            className="absolute pointer-events-none z-0"
            style={{ top: '9%', left: 0, animation: 'bird-fly-ltr-1 26s linear infinite' }}
          >
            <div style={{ animation: 'bird-flight-bob 2s ease-in-out infinite' }}>
              <PixelBird variant="seagull" className="w-7 h-5 sm:w-9 sm:h-7" />
            </div>
          </div>

          <div
            className="absolute pointer-events-none z-0"
            style={{ top: '17%', left: 0, animation: 'bird-fly-ltr-2 22s linear infinite 6s' }}
          >
            <div style={{ animation: 'bird-flight-bob 1.6s ease-in-out infinite' }}>
              <PixelBird variant="parrot" className="w-6 h-4 sm:w-8 sm:h-6" />
            </div>
          </div>

          <div
            className="absolute pointer-events-none z-0"
            style={{ top: '25%', left: 0, animation: 'bird-fly-ltr-3 32s linear infinite 14s' }}
          >
            <div style={{ animation: 'bird-flight-bob 2.4s ease-in-out infinite' }}>
              <PixelBird variant="bluebird" className="w-5 h-3.5 sm:w-6 sm:h-4.5" />
            </div>
          </div>

          <div
            className="absolute pointer-events-none z-0"
            style={{ top: '13%', left: 0, animation: 'bird-fly-ltr-4 30s linear infinite 19s' }}
          >
            <div style={{ animation: 'bird-flight-bob 2.2s ease-in-out infinite' }}>
              <PixelBird variant="seagull" className="w-6 h-4 sm:w-7 sm:h-5" />
            </div>
          </div>
        </>
      )}

      <div className={`absolute -bottom-4 left-[-18px] sm:left-1 md:left-4 z-0 w-32 sm:w-44 md:w-52 lg:w-60 h-48 sm:h-64 md:h-80 lg:h-96 animate-palm-sway-l opacity-90 ${dark ? 'night-scenery' : ''}`}>
        <PixelPalmTree className="w-full h-full" />
      </div>

      <div className={`hidden sm:block absolute bottom-0 left-16 md:left-24 lg:left-32 z-0 w-24 sm:w-32 md:w-36 h-36 sm:h-48 md:h-56 animate-palm-sway-r opacity-70 ${dark ? 'night-scenery' : ''}`}>
        <PixelPalmTree flip className="w-full h-full" />
      </div>

      <div className={`absolute -bottom-4 right-[-18px] sm:right-1 md:right-4 z-0 w-32 sm:w-44 md:w-52 lg:w-60 h-48 sm:h-64 md:h-80 lg:h-96 animate-palm-sway-r opacity-90 ${dark ? 'night-scenery' : ''}`}>
        <PixelPalmTree flip className="w-full h-full" />
      </div>

      <div className={`hidden sm:block absolute bottom-0 right-16 md:right-24 lg:right-32 z-0 w-24 sm:w-32 md:w-36 h-36 sm:h-48 md:h-56 animate-palm-sway-l opacity-70 ${dark ? 'night-scenery' : ''}`}>
        <PixelPalmTree className="w-full h-full" />
      </div>

      <div
        className={`absolute bottom-0 inset-x-0 h-4 pointer-events-none ${
          dark
            ? 'bg-gradient-to-t from-slate-900/70 via-slate-900/30 to-transparent'
            : 'bg-gradient-to-t from-amber-200/40 via-amber-100/20 to-transparent'
        }`}
      />
    </div>
  );
};

const PixelPalmTreeShape = ({
  flip = false,
}: {
  flip?: boolean;
}) => {
  return (
    <g transform={flip ? 'translate(80, 0) scale(-1, 1)' : undefined}>
      <rect x="24" y="88" width="30" height="6" fill="#090d16" />
      <rect x="25" y="89" width="28" height="4" fill="#fbbf24" />
      <rect x="27" y="89" width="14" height="2" fill="#fef08a" />
      <rect x="28" y="91" width="20" height="2" fill="#d97706" />

      <rect x="35" y="80" width="11" height="9" fill="#090d16" />
      <rect x="36" y="81" width="9" height="7" fill="#78350f" />
      <rect x="37" y="81" width="3" height="6" fill="#b45309" />
      <rect x="42" y="82" width="2" height="6" fill="#451a03" />

      <rect x="34" y="71" width="11" height="10" fill="#090d16" />
      <rect x="35" y="72" width="9" height="8" fill="#78350f" />
      <rect x="36" y="72" width="3" height="7" fill="#b45309" />
      <rect x="41" y="73" width="2" height="7" fill="#451a03" />

      <rect x="33" y="61" width="11" height="11" fill="#090d16" />
      <rect x="34" y="62" width="9" height="9" fill="#78350f" />
      <rect x="35" y="62" width="3" height="8" fill="#b45309" />
      <rect x="40" y="63" width="2" height="8" fill="#451a03" />

      <rect x="32" y="51" width="11" height="11" fill="#090d16" />
      <rect x="33" y="52" width="9" height="9" fill="#78350f" />
      <rect x="34" y="52" width="3" height="8" fill="#b45309" />
      <rect x="39" y="53" width="2" height="8" fill="#451a03" />

      <rect x="32" y="41" width="11" height="11" fill="#090d16" />
      <rect x="33" y="42" width="9" height="9" fill="#78350f" />
      <rect x="34" y="42" width="3" height="8" fill="#b45309" />
      <rect x="39" y="43" width="2" height="8" fill="#451a03" />

      <rect x="33" y="32" width="10" height="10" fill="#090d16" />
      <rect x="34" y="33" width="8" height="8" fill="#78350f" />
      <rect x="35" y="33" width="3" height="7" fill="#b45309" />

      <g>
        <rect x="29" y="35" width="7" height="7" fill="#090d16" />
        <rect x="30" y="36" width="5" height="5" fill="#582900" />
        <rect x="31" y="36" width="2" height="2" fill="#92400e" />

        <rect x="38" y="35" width="7" height="7" fill="#090d16" />
        <rect x="39" y="36" width="5" height="5" fill="#582900" />
        <rect x="40" y="36" width="2" height="2" fill="#92400e" />

        <rect x="34" y="40" width="7" height="7" fill="#090d16" />
        <rect x="35" y="41" width="5" height="5" fill="#451a03" />
        <rect x="36" y="41" width="2" height="2" fill="#78350f" />
      </g>

      <g>
        <rect x="34" y="2" width="8" height="6" fill="#090d16" />
        <rect x="35" y="3" width="6" height="4" fill="#86efac" />
        <rect x="33" y="7" width="10" height="8" fill="#090d16" />
        <rect x="34" y="8" width="8" height="6" fill="#4ade80" />
        <rect x="32" y="14" width="12" height="8" fill="#090d16" />
        <rect x="33" y="15" width="10" height="6" fill="#22c55e" />
        <rect x="32" y="21" width="12" height="8" fill="#090d16" />
        <rect x="33" y="22" width="10" height="6" fill="#16a34a" />

        <rect x="24" y="10" width="10" height="8" fill="#090d16" />
        <rect x="25" y="11" width="8" height="6" fill="#4ade80" />
        <rect x="17" y="13" width="9" height="7" fill="#090d16" />
        <rect x="18" y="14" width="7" height="5" fill="#22c55e" />
        <rect x="10" y="17" width="9" height="7" fill="#090d16" />
        <rect x="11" y="18" width="7" height="5" fill="#4ade80" />
        <rect x="5" y="22" width="7" height="7" fill="#090d16" />
        <rect x="6" y="23" width="5" height="5" fill="#22c55e" />
        <rect x="2" y="28" width="5" height="7" fill="#090d16" />
        <rect x="3" y="29" width="3" height="5" fill="#16a34a" />

        <rect x="42" y="10" width="10" height="8" fill="#090d16" />
        <rect x="43" y="11" width="8" height="6" fill="#4ade80" />
        <rect x="50" y="13" width="9" height="7" fill="#090d16" />
        <rect x="51" y="14" width="7" height="5" fill="#22c55e" />
        <rect x="57" y="17" width="9" height="7" fill="#090d16" />
        <rect x="58" y="18" width="7" height="5" fill="#4ade80" />
        <rect x="64" y="22" width="7" height="7" fill="#090d16" />
        <rect x="65" y="23" width="5" height="5" fill="#22c55e" />
        <rect x="69" y="28" width="5" height="7" fill="#090d16" />
        <rect x="70" y="29" width="3" height="5" fill="#16a34a" />

        <rect x="23" y="27" width="10" height="8" fill="#090d16" />
        <rect x="24" y="28" width="8" height="6" fill="#16a34a" />
        <rect x="15" y="30" width="10" height="8" fill="#090d16" />
        <rect x="16" y="31" width="8" height="6" fill="#22c55e" />
        <rect x="8" y="35" width="9" height="8" fill="#090d16" />
        <rect x="9" y="36" width="7" height="6" fill="#16a34a" />
        <rect x="2" y="41" width="8" height="8" fill="#090d16" />
        <rect x="3" y="42" width="6" height="6" fill="#15803d" />
        <rect x="0" y="48" width="5" height="7" fill="#090d16" />
        <rect x="1" y="49" width="3" height="5" fill="#14532d" />

        <rect x="43" y="27" width="10" height="8" fill="#090d16" />
        <rect x="44" y="28" width="8" height="6" fill="#16a34a" />
        <rect x="51" y="30" width="10" height="8" fill="#090d16" />
        <rect x="52" y="31" width="8" height="6" fill="#22c55e" />
        <rect x="59" y="35" width="9" height="8" fill="#090d16" />
        <rect x="60" y="36" width="7" height="6" fill="#16a34a" />
        <rect x="66" y="41" width="8" height="8" fill="#090d16" />
        <rect x="67" y="42" width="6" height="6" fill="#15803d" />
        <rect x="71" y="48" width="5" height="7" fill="#090d16" />
        <rect x="72" y="49" width="3" height="5" fill="#14532d" />

        <rect x="30" y="26" width="16" height="8" fill="#090d16" />
        <rect x="31" y="27" width="14" height="6" fill="#15803d" />
        <rect x="33" y="28" width="10" height="2" fill="#22c55e" />
      </g>
    </g>
  );
};

export const PixelStarGlyph = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 64 64"
    className={className ?? 'w-10 h-10 drop-shadow-[2px_3px_0_#090d16]'}
  >
    <defs>
      <linearGradient id="facet-light" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fffde7" />
        <stop offset="100%" stopColor="#fff59d" />
      </linearGradient>
      <linearGradient id="facet-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="100%" stopColor="#facc15" />
      </linearGradient>
      <linearGradient id="facet-amber" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
      <linearGradient id="facet-dark" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>

    {/* Outer bold outline matching game pixel theme */}
    <polygon
      points="32,4 39.5,23 59,24 42,37 49,56 32,45 15,56 22,37 5,24 24.5,23"
      fill="#090d16"
      stroke="#090d16"
      strokeWidth="5"
      strokeLinejoin="round"
    />

    {/* Facets for authentic 3D gold trophy depth */}
    {/* Top point left facet (brightest light) */}
    <polygon points="32,33 32,5 24.5,23" fill="url(#facet-light)" />
    {/* Top point right facet */}
    <polygon points="32,33 32,5 39.5,23" fill="url(#facet-gold)" />
    {/* Top-right point upper facet */}
    <polygon points="32,33 39.5,23 58,24" fill="url(#facet-gold)" />
    {/* Top-right point lower facet (shade) */}
    <polygon points="32,33 58,24 42,37" fill="url(#facet-amber)" />
    {/* Bottom-right point upper facet */}
    <polygon points="32,33 42,37 48,55" fill="url(#facet-amber)" />
    {/* Bottom-right point lower facet (deep shade) */}
    <polygon points="32,33 48,55 32,45" fill="url(#facet-dark)" />
    {/* Bottom-left point lower facet (deep shade) */}
    <polygon points="32,33 32,45 16,55" fill="url(#facet-dark)" />
    {/* Bottom-left point upper facet */}
    <polygon points="32,33 16,55 22,37" fill="url(#facet-amber)" />
    {/* Top-left point lower facet */}
    <polygon points="32,33 22,37 6,24" fill="url(#facet-amber)" />
    {/* Top-left point upper facet (light) */}
    <polygon points="32,33 6,24 24.5,23" fill="url(#facet-light)" />

    {/* Specular sparkle gleam */}
    <circle cx="28" cy="18" r="2.5" fill="#ffffff" />
    <circle cx="34" cy="22" r="1.5" fill="#ffffff" opacity="0.85" />
  </svg>
);

export const PixelEmptyStarGlyph = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 64 64"
    className={className ?? 'w-10 h-10'}
  >
    <polygon
      points="32,4 39.5,23 59,24 42,37 49,56 32,45 15,56 22,37 5,24 24.5,23"
      fill="#3d1805"
      fillOpacity="0.4"
      stroke="#090d16"
      strokeWidth="4"
      strokeLinejoin="round"
      strokeOpacity="0.85"
    />
  </svg>
);

export const PixelSparkleGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 7 7" shapeRendering="crispEdges" className={className ?? 'w-3 h-3'}>
    <rect x="3" y="0" width="1" height="7" fill="#fde047" />
    <rect x="0" y="3" width="7" height="1" fill="#fde047" />
    <rect x="2" y="2" width="3" height="3" fill="#ffffff" />
  </svg>
);

export type PixelTreasureChestRevealProps = {
  starsEarned: number;
  className?: string;
};

export const PixelTreasureChestReveal = ({
  starsEarned,
  className,
}: PixelTreasureChestRevealProps) => {
  const earned = Math.max(0, Math.min(starsEarned, 3));

  return (
    <div
      role="img"
      aria-label={`Treasure chest opens, revealing ${starsEarned} earned stars`}
      className={`relative mx-auto my-2 w-[320px] h-[192px] max-w-full rounded-sm border-[3px] border-[#090d16] shadow-[4px_4px_0_#090d16] overflow-hidden select-none bg-[#E8AB72] ${className ?? ''}`}
      style={{ width: '320px', maxWidth: '100%', height: '192px', background: '#E8AB72' }}
    >
      {/* Background radial soft aura */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_70%,rgba(255,255,255,0.25)_0%,rgba(255,255,255,0.08)_45%,transparent_70%)] pointer-events-none" />

      {/* Retro fanfare sunburst rays */}
      <svg
        viewBox="0 0 320 192"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
        aria-hidden="true"
      >
        <polygon points="160,136 0,0 50,0" fill="#ffffff" />
        <polygon points="160,136 110,0 180,0" fill="#ffffff" />
        <polygon points="160,136 240,0 300,0" fill="#ffffff" />
        <polygon points="160,136 320,30 320,80" fill="#ffffff" />
        <polygon points="160,136 320,120 320,165" fill="#ffffff" />
        <polygon points="160,136 0,30 0,80" fill="#ffffff" />
        <polygon points="160,136 0,120 0,165" fill="#ffffff" />
      </svg>

      {/* Ground platform floor with rich wooden contrast */}
      <div className="absolute bottom-0 inset-x-0 h-4 bg-[#78350f] border-t-2 border-[#451a03]" />

      {/* Ground contact shadow under chest */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-2.5 rounded-full bg-[#1c0802]/45 blur-[1px] pointer-events-none" />

      {/* Radiant conical light beam from open chest interior */}
      <div className="treasure-light-beam absolute bottom-[38px] left-1/2 w-48 h-36 pointer-events-none z-15 overflow-hidden">
        <div className="w-full h-full bg-gradient-to-t from-amber-300/75 via-yellow-200/35 to-transparent [clip-path:polygon(32%_100%,68%_100%,100%_0%,0%_0%)]" />
      </div>

      {/* Star Slots / Popping Stars */}
      {/* Slot 1: Left Star */}
      <div
        className="absolute left-[calc(50%-66px)] top-[36px] -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center z-20 pointer-events-none"
        aria-hidden="true"
      >
        <PixelEmptyStarGlyph className="w-11 h-11 rotate-[-8deg]" />
        {earned >= 1 && (
          <div className="absolute inset-0 flex items-center justify-center treasure-star-burst-1">
            <div className="treasure-star-float-1 flex items-center justify-center">
              <PixelStarGlyph className="w-11 h-11 drop-shadow-[0_4px_10px_rgba(234,179,8,0.85)]" />
              <PixelSparkleGlyph className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 treasure-sparkle-1" />
              <PixelSparkleGlyph className="absolute -bottom-1 -right-1 w-3 h-3 treasure-sparkle-2" />
            </div>
          </div>
        )}
      </div>

      {/* Slot 2: Center Star (Grand King Star) */}
      <div
        className="absolute left-1/2 top-[22px] -translate-x-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center z-20 pointer-events-none"
        aria-hidden="true"
      >
        <PixelEmptyStarGlyph className="w-14 h-14" />
        {earned >= 2 && (
          <div className="absolute inset-0 flex items-center justify-center treasure-star-burst-2">
            <div className="treasure-star-float-2 flex items-center justify-center">
              <PixelStarGlyph className="w-14 h-14 drop-shadow-[0_6px_14px_rgba(250,204,21,0.95)]" />
              <PixelSparkleGlyph className="absolute -top-2 -right-1.5 w-4 h-4 treasure-sparkle-2" />
              <PixelSparkleGlyph className="absolute -top-1 -left-2 w-3.5 h-3.5 treasure-sparkle-3" />
            </div>
          </div>
        )}
      </div>

      {/* Slot 3: Right Star */}
      <div
        className="absolute left-[calc(50%+66px)] top-[36px] -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center z-20 pointer-events-none"
        aria-hidden="true"
      >
        <PixelEmptyStarGlyph className="w-11 h-11 rotate-[8deg]" />
        {earned >= 3 && (
          <div className="absolute inset-0 flex items-center justify-center treasure-star-burst-3">
            <div className="treasure-star-float-3 flex items-center justify-center">
              <PixelStarGlyph className="w-11 h-11 drop-shadow-[0_4px_10px_rgba(234,179,8,0.85)]" />
              <PixelSparkleGlyph className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 treasure-sparkle-3" />
              <PixelSparkleGlyph className="absolute -bottom-1 -left-1 w-3 h-3 treasure-sparkle-1" />
            </div>
          </div>
        )}
      </div>

      {/* Treasure Chest */}
      <div className="absolute bottom-[10px] left-1/2 -translate-x-1/2 w-[140px] z-10">
        <div className="treasure-chest-shake w-full">
          {/* Chest Base Body */}
          <svg
            viewBox="0 0 72 26"
            shapeRendering="crispEdges"
            className="w-full h-auto drop-shadow-[3px_3px_0_#090d16]"
          >
            {/* Base outline */}
            <rect x="1" y="1" width="70" height="24" fill="#090d16" />

            {/* Inside cavity background (visible when open) */}
            <rect x="3" y="2" width="66" height="7" fill="#1e0903" />

            {/* Treasure mound inside: gold coins */}
            <rect x="5" y="4" width="62" height="4" fill="#f59e0b" />
            <rect x="7" y="3" width="10" height="3" fill="#fbbf24" />
            <rect x="19" y="3" width="12" height="3" fill="#fde047" />
            <rect x="33" y="2" width="8" height="4" fill="#fef08a" />
            <rect x="43" y="3" width="12" height="3" fill="#fde047" />
            <rect x="57" y="3" width="8" height="3" fill="#fbbf24" />

            {/* Jeweled gems in the treasure */}
            <rect x="11" y="2" width="3" height="3" fill="#ef4444" />
            <rect x="12" y="3" width="1" height="1" fill="#ffffff" />
            <rect x="23" y="2" width="3" height="3" fill="#10b981" />
            <rect x="24" y="3" width="1" height="1" fill="#ffffff" />
            <rect x="36" y="2" width="3" height="3" fill="#38bdf8" />
            <rect x="37" y="3" width="1" height="1" fill="#ffffff" />
            <rect x="50" y="2" width="3" height="3" fill="#c084fc" />

            {/* Wooden body planks */}
            <rect x="3" y="8" width="66" height="16" fill="#92400e" />
            <rect x="3" y="9" width="66" height="4" fill="#b45309" />
            <rect x="3" y="14" width="66" height="4" fill="#a16207" />
            <rect x="3" y="19" width="66" height="4" fill="#78350f" />
            <rect x="3" y="13" width="66" height="1" fill="#451a03" />
            <rect x="3" y="18" width="66" height="1" fill="#451a03" />

            {/* Wood grain accents */}
            <rect x="15" y="10" width="6" height="1" fill="#d97706" />
            <rect x="38" y="11" width="8" height="1" fill="#d97706" />
            <rect x="54" y="10" width="5" height="1" fill="#d97706" />
            <rect x="24" y="15" width="8" height="1" fill="#d97706" />
            <rect x="46" y="16" width="7" height="1" fill="#d97706" />

            {/* Left iron strap & rivets */}
            <rect x="3" y="8" width="8" height="16" fill="#18181b" />
            <rect x="4" y="9" width="6" height="14" fill="#3f3f46" />
            <rect x="6" y="10" width="2" height="2" fill="#e4e4e7" />
            <rect x="6" y="15" width="2" height="2" fill="#e4e4e7" />
            <rect x="6" y="20" width="2" height="2" fill="#e4e4e7" />

            {/* Right iron strap & rivets */}
            <rect x="61" y="8" width="8" height="16" fill="#18181b" />
            <rect x="62" y="9" width="6" height="14" fill="#3f3f46" />
            <rect x="64" y="10" width="2" height="2" fill="#e4e4e7" />
            <rect x="64" y="15" width="2" height="2" fill="#e4e4e7" />
            <rect x="64" y="20" width="2" height="2" fill="#e4e4e7" />

            {/* Bottom iron rim */}
            <rect x="3" y="22" width="66" height="2" fill="#18181b" />
            <rect x="3" y="23" width="66" height="1" fill="#27272a" />

            {/* Golden lock plate in center */}
            <rect x="32" y="9" width="8" height="10" fill="#090d16" />
            <rect x="33" y="10" width="6" height="8" fill="#eab308" />
            <rect x="34" y="11" width="4" height="2" fill="#fef08a" />
            <rect x="34" y="14" width="4" height="4" fill="#ca8a04" />
            <rect x="35" y="14" width="2" height="2" fill="#090d16" />
            <rect x="35" y="16" width="2" height="1" fill="#090d16" />
          </svg>
        </div>
      </div>

      {/* Chest Lid */}
      <div className="absolute bottom-[32px] left-1/2 -translate-x-1/2 w-[140px] z-20 pointer-events-none">
        <div className="treasure-chest-lid w-full">
          <svg
            viewBox="0 0 72 16"
            shapeRendering="crispEdges"
            className="w-full h-auto drop-shadow-[3px_3px_0_#090d16]"
          >
            {/* Arched lid outline */}
            <rect x="8" y="1" width="56" height="1" fill="#090d16" />
            <rect x="4" y="2" width="64" height="2" fill="#090d16" />
            <rect x="2" y="4" width="68" height="2" fill="#090d16" />
            <rect x="1" y="6" width="70" height="9" fill="#090d16" />

            {/* Wooden lid arched planks */}
            <rect x="8" y="2" width="56" height="1" fill="#f59e0b" />
            <rect x="5" y="3" width="62" height="2" fill="#d97706" />
            <rect x="3" y="5" width="66" height="2" fill="#b45309" />
            <rect x="3" y="7" width="66" height="7" fill="#92400e" />

            {/* Plank shading */}
            <rect x="3" y="8" width="66" height="2" fill="#b45309" />
            <rect x="3" y="11" width="66" height="2" fill="#78350f" />
            <rect x="3" y="13" width="66" height="1" fill="#451a03" />

            {/* Left iron band */}
            <rect x="3" y="3" width="8" height="11" fill="#18181b" />
            <rect x="4" y="4" width="6" height="9" fill="#3f3f46" />
            <rect x="6" y="5" width="2" height="2" fill="#e4e4e7" />
            <rect x="6" y="10" width="2" height="2" fill="#e4e4e7" />

            {/* Right iron band */}
            <rect x="61" y="3" width="8" height="11" fill="#18181b" />
            <rect x="62" y="4" width="6" height="9" fill="#3f3f46" />
            <rect x="64" y="5" width="2" height="2" fill="#e4e4e7" />
            <rect x="64" y="10" width="2" height="2" fill="#e4e4e7" />

            {/* Center golden hasp / latch */}
            <rect x="32" y="7" width="8" height="8" fill="#090d16" />
            <rect x="33" y="8" width="6" height="6" fill="#fde047" />
            <rect x="34" y="9" width="4" height="2" fill="#ffffff" />
            <rect x="34" y="12" width="4" height="2" fill="#ca8a04" />
          </svg>
        </div>
      </div>
    </div>
  );
};
