import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import mapSampleJson from '../data/californiaMapSample.json';

interface MapBlock {
  lon: number;
  lat: number;
  inc: number;
  val: number;
  pop: number;
  age: number;
  rooms: number;
  prox: string;
}

type ColorMetric = 'price' | 'income';
type FocusFilter = 'all' | 'luxury' | 'high_income' | 'affordable';

const BLOCKS = mapSampleJson as MapBlock[];

// Simplified California boundary polygon [lon, lat]
const CA_POLYGON: Array<[number, number]> = [
  [-124.21, 42.0],
  [-120.0, 42.0],
  [-120.0, 39.0],
  [-119.3, 38.45],
  [-117.85, 37.35],
  [-116.4, 36.15],
  [-114.63, 35.0],
  [-114.13, 34.3],
  [-114.52, 33.4],
  [-114.72, 32.72],
  [-117.12, 32.53],
  [-117.28, 32.85],
  [-117.6, 33.38],
  [-118.18, 33.74],
  [-118.5, 34.03],
  [-119.25, 34.18],
  [-120.47, 34.45],
  [-120.64, 34.95],
  [-120.88, 35.38],
  [-121.85, 36.3],
  [-121.95, 36.62],
  [-121.8, 36.97],
  [-122.4, 37.45],
  [-122.51, 37.78],
  [-122.35, 37.98],
  [-123.02, 38.31],
  [-123.72, 38.95],
  [-123.82, 39.55],
  [-124.36, 40.44],
  [-124.16, 41.15],
  [-124.21, 42.0],
];

const CITIES: Array<{ name: string; lon: number; lat: number; align: 'start' | 'end' }> = [
  { name: 'San Francisco', lon: -122.42, lat: 37.77, align: 'end' },
  { name: 'Sacramento', lon: -121.49, lat: 38.58, align: 'start' },
  { name: 'San Jose', lon: -121.89, lat: 37.34, align: 'start' },
  { name: 'Fresno', lon: -119.79, lat: 36.74, align: 'start' },
  { name: 'Los Angeles', lon: -118.24, lat: 34.05, align: 'start' },
  { name: 'San Diego', lon: -117.16, lat: 32.72, align: 'end' },
];

function priceColor(val100k: number): string {
  if (val100k >= 4.0) return '#dc2626'; // Crimson ($400k-$500k+)
  if (val100k >= 2.75) return '#d97706'; // Amber ($275k-$400k)
  if (val100k >= 1.75) return '#059669'; // Emerald ($175k-$275k)
  if (val100k >= 1.1) return '#0284c7'; // Azure ($110k-$175k)
  return '#64748b'; // Slate (<$110k)
}

function incomeColor(medInc: number): string {
  if (medInc >= 7.0) return '#7c3aed'; // Violet ($70k+)
  if (medInc >= 5.0) return '#1d4ed8'; // Royal Blue ($50k-$70k)
  if (medInc >= 3.5) return '#0284c7'; // Sky ($35k-$50k)
  if (medInc >= 2.4) return '#0d9488'; // Teal ($24k-$35k)
  return '#64748b'; // Slate (<$24k)
}

export const CaliforniaMapExplorer: React.FC = () => {
  const [colorBy, setColorBy] = useState<ColorMetric>('price');
  const [minIncome, setMinIncome] = useState<number>(0.5);
  const [minPrice, setMinPrice] = useState<number>(0.15);
  const [maxPrice, setMaxPrice] = useState<number>(5.05);
  const [focusPreset, setFocusPreset] = useState<FocusFilter>('all');
  const [hoveredBlock, setHoveredBlock] = useState<MapBlock | null>(null);
  const [pinnedBlock, setPinnedBlock] = useState<MapBlock | null>(null);

  // Equirectangular projection tuned for California (~37 deg N -> cos(37°) ≈ 0.80)
  const lonMin = -124.8;
  const lonMax = -113.8;
  const latMin = 32.2;
  const latMax = 42.3;
  const svgW = 540;
  const svgH = 580;
  const pad = 28;
  const innerW = svgW - pad * 2;
  const innerH = svgH - pad * 2;

  const project = (lon: number, lat: number): [number, number] => {
    const x = pad + ((lon - lonMin) / (lonMax - lonMin)) * innerW;
    const y = pad + innerH - ((lat - latMin) / (latMax - latMin)) * innerH;
    return [x, y];
  };

  const caPathD = useMemo(() => {
    return (
      CA_POLYGON.map(([lon, lat], idx) => {
        const [x, y] = project(lon, lat);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ') + ' Z'
    );
  }, []);

  const applyFocusPreset = (preset: FocusFilter) => {
    setFocusPreset(preset);
    if (preset === 'all') {
      setMinIncome(0.5);
      setMinPrice(0.15);
      setMaxPrice(5.05);
    } else if (preset === 'luxury') {
      setMinIncome(0.5);
      setMinPrice(3.5);
      setMaxPrice(5.05);
    } else if (preset === 'high_income') {
      setMinIncome(6.0);
      setMinPrice(0.15);
      setMaxPrice(5.05);
    } else if (preset === 'affordable') {
      setMinIncome(0.5);
      setMinPrice(0.15);
      setMaxPrice(1.8);
    }
  };

  const { matchedBlocks, stats } = useMemo(() => {
    const matched = BLOCKS.filter(
      (b) => b.inc >= minIncome && b.val >= minPrice && b.val <= maxPrice
    );
    const n = matched.length;
    const meanVal = n > 0 ? matched.reduce((s, b) => s + b.val, 0) / n : 0;
    const meanInc = n > 0 ? matched.reduce((s, b) => s + b.inc, 0) / n : 0;
    return {
      matchedBlocks: new Set(matched),
      stats: {
        count: n,
        pct: ((n / BLOCKS.length) * 100).toFixed(1),
        meanVal,
        meanInc,
      },
    };
  }, [minIncome, minPrice, maxPrice]);

  const inspectedBlock = hoveredBlock ?? pinnedBlock;

  const legendItems =
    colorBy === 'price'
      ? [
          { color: '#64748b', label: '< $110k' },
          { color: '#0284c7', label: '$110k–$175k' },
          { color: '#059669', label: '$175k–$275k' },
          { color: '#d97706', label: '$275k–$400k' },
          { color: '#dc2626', label: '$400k–$500k+' },
        ]
      : [
          { color: '#64748b', label: '< $24k' },
          { color: '#0d9488', label: '$24k–$35k' },
          { color: '#0284c7', label: '$35k–$50k' },
          { color: '#1d4ed8', label: '$50k–$70k' },
          { color: '#7c3aed', label: '$70k+' },
        ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Interactive California Spatial Map */}
      <div className="lg:col-span-7 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Map color encoding"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setColorBy('price')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                colorBy === 'price'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Color by House Price
            </button>
            <button
              type="button"
              onClick={() => setColorBy('income')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                colorBy === 'income'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Color by Median Income
            </button>
          </div>

          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {stats.count.toLocaleString()} / {BLOCKS.length.toLocaleString()} blocks ({stats.pct}%)
          </span>
        </div>

        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto bg-slate-50/70 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800"
          role="img"
          aria-label="Interactive California Census block map colored by house price and median income"
        >
          {/* Lat/Lon graticule lines */}
          {[-124, -122, -120, -118, -116, -114].map((lon) => {
            const [x] = project(lon, latMin);
            return (
              <g key={`lon-${lon}`}>
                <line
                  x1={x}
                  y1={pad}
                  x2={x}
                  y2={svgH - pad}
                  className="stroke-slate-200/70 dark:stroke-slate-800/70"
                  strokeDasharray="3 3"
                />
                <text
                  x={x}
                  y={svgH - 10}
                  textAnchor="middle"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {lon}°
                </text>
              </g>
            );
          })}
          {[34, 36, 38, 40, 42].map((lat) => {
            const [, y] = project(lonMin, lat);
            return (
              <g key={`lat-${lat}`}>
                <line
                  x1={pad}
                  y1={y}
                  x2={svgW - pad}
                  y2={y}
                  className="stroke-slate-200/70 dark:stroke-slate-800/70"
                  strokeDasharray="3 3"
                />
                <text
                  x={pad - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {lat}°N
                </text>
              </g>
            );
          })}

          {/* California Landmass Polygon */}
          <path
            d={caPathD}
            className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
            strokeWidth={1.5}
          />

          {/* Census Block Group Scatter Points */}
          {BLOCKS.map((block, idx) => {
            const [cx, cy] = project(block.lon, block.lat);
            const isMatched = matchedBlocks.has(block);
            const isActive = inspectedBlock === block;
            const fill =
              colorBy === 'price' ? priceColor(block.val) : incomeColor(block.inc);
            // Subtle radius encoding by income (or price)
            const baseR =
              colorBy === 'price'
                ? Math.max(2.3, Math.min(5.2, 1.9 + block.inc * 0.28))
                : Math.max(2.3, Math.min(5.2, 1.9 + block.val * 0.55));

            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={isActive ? baseR + 2.5 : baseR}
                fill={fill}
                fillOpacity={isActive ? 1 : isMatched ? 0.72 : 0.08}
                stroke={isActive ? '#0f172a' : 'none'}
                strokeWidth={isActive ? 1.5 : 0}
                className="cursor-pointer transition-opacity duration-150"
                onMouseEnter={() => setHoveredBlock(block)}
                onMouseLeave={() => setHoveredBlock(null)}
                onClick={() =>
                  setPinnedBlock((prev) => (prev === block ? null : block))
                }
              />
            );
          })}

          {/* City Reference Markers */}
          {CITIES.map((city) => {
            const [cx, cy] = project(city.lon, city.lat);
            return (
              <g key={city.name} className="pointer-events-none">
                <circle
                  cx={cx}
                  cy={cy}
                  r={3}
                  className="fill-slate-900 dark:fill-slate-100 stroke-white dark:stroke-slate-900"
                  strokeWidth={1.25}
                />
                <text
                  x={city.align === 'start' ? cx + 6 : cx - 6}
                  y={cy - 4}
                  textAnchor={city.align}
                  className="fill-slate-800 dark:fill-slate-200 text-[10px] font-semibold"
                >
                  {city.name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Color Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {legendItems.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-mono tabular-nums text-[11px]"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
              </span>
            ))}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Click any point to pin details
          </span>
        </div>
      </div>

      {/* Right: Highlight Filters, Subset Stats & Block Inspector */}
      <div className="lg:col-span-5 space-y-5">
        {/* Highlight Preset Buttons */}
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Highlight Block Groups
            </h3>
            <button
              type="button"
              onClick={() => applyFocusPreset('all')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'all' as const, label: 'All Blocks' },
              { id: 'luxury' as const, label: 'Coastal / ≥$350k' },
              { id: 'high_income' as const, label: 'MedInc ≥ $60k' },
              { id: 'affordable' as const, label: 'Value ≤ $180k' },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyFocusPreset(btn.id)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                  focusPreset === btn.id
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 dark:border-blue-500 text-blue-900 dark:text-blue-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Interactive Threshold Sliders */}
          <div className="space-y-3.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label
                  htmlFor="map-min-income"
                  className="font-medium text-slate-700 dark:text-slate-300"
                >
                  Min Median Income (MedInc)
                </label>
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                  ≥ {minIncome.toFixed(1)} (${Math.round(minIncome * 10)}k)
                </span>
              </div>
              <input
                id="map-min-income"
                type="range"
                min={0.5}
                max={12.0}
                step={0.5}
                value={minIncome}
                onChange={(e) => {
                  setFocusPreset('all');
                  setMinIncome(parseFloat(e.target.value));
                }}
                className="w-full housing-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label
                  htmlFor="map-min-price"
                  className="font-medium text-slate-700 dark:text-slate-300"
                >
                  Min House Value (MedHouseVal)
                </label>
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                  ≥ ${(minPrice * 100000).toLocaleString()}
                </span>
              </div>
              <input
                id="map-min-price"
                type="range"
                min={0.15}
                max={4.8}
                step={0.15}
                value={minPrice}
                onChange={(e) => {
                  setFocusPreset('all');
                  const next = parseFloat(e.target.value);
                  setMinPrice(next);
                  if (next > maxPrice) setMaxPrice(5.05);
                }}
                className="w-full housing-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label
                  htmlFor="map-max-price"
                  className="font-medium text-slate-700 dark:text-slate-300"
                >
                  Max House Value Cap
                </label>
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                  ≤ ${(Math.min(5.0, maxPrice) * 100000).toLocaleString()}
                </span>
              </div>
              <input
                id="map-max-price"
                type="range"
                min={0.6}
                max={5.05}
                step={0.15}
                value={maxPrice}
                onChange={(e) => {
                  setFocusPreset('all');
                  const next = parseFloat(e.target.value);
                  setMaxPrice(next);
                  if (next < minPrice) setMinPrice(0.15);
                }}
                className="w-full housing-slider"
              />
            </div>
          </div>
        </div>

        {/* Highlighted Subset Live Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Subset Mean Price
            </p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {stats.count > 0
                ? `$${Math.round(stats.meanVal * 100000).toLocaleString()}`
                : '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Subset Mean Income
            </p>
            <p className="text-xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400">
              {stats.count > 0
                ? `$${Math.round(stats.meanInc * 10000).toLocaleString()}`
                : '—'}
            </p>
          </div>
        </div>

        {/* Selected / Hovered Block Inspector */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Block Group Inspector
            </h3>
            {pinnedBlock && (
              <button
                type="button"
                onClick={() => setPinnedBlock(null)}
                className="text-xs text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Unpin
              </button>
            )}
          </div>

          {inspectedBlock ? (
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Median House Value</p>
                <p className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums text-sm mt-0.5">
                  ${Math.round(inspectedBlock.val * 100000).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Median Income</p>
                <p className="font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums text-sm mt-0.5">
                  ${Math.round(inspectedBlock.inc * 10000).toLocaleString()} ({inspectedBlock.inc.toFixed(2)})
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Coordinates</p>
                <p className="font-mono text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                  {inspectedBlock.lat.toFixed(2)}°N, {inspectedBlock.lon.toFixed(2)}°
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Ocean Proximity</p>
                <p className="font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                  {inspectedBlock.prox || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">House Age / Rooms</p>
                <p className="font-mono text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                  {inspectedBlock.age} yrs · {inspectedBlock.rooms} rooms
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Block Population</p>
                <p className="font-mono text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                  {inspectedBlock.pop.toLocaleString()}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Hover or click any census block point on the California map to inspect its median house value, household income, coordinates, and ocean proximity.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
