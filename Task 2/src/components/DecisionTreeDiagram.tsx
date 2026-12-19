import React, { useState } from 'react';
import { TASK2_DATA } from '../utils/task2Predictor';
import type { TreeNode } from '../types/task2';

const FEAT_NAMES = TASK2_DATA.datasetAudit.featCols;

interface PositionedNode {
  id: string;
  node: TreeNode;
  x: number;
  y: number;
  depth: number;
  parentX?: number;
  parentY?: number;
  edgeLabel?: string;
}

export const DecisionTreeDiagram: React.FC = () => {
  const root = TASK2_DATA.decisionTreeDisplay;
  const [selectedId, setSelectedId] = useState<string>('0');

  const nodeW = 128;
  const nodeH = 54;
  const svgW = 1140;
  const svgH = 380;
  const levelY = [36, 130, 224, 318];

  const items: PositionedNode[] = [];
  let leafCounter = 0;

  // Count display leaves at bottom to spread evenly
  function countLeaves(n: TreeNode): number {
    if (n.leaf || !n.l || !n.r) return 1;
    return countLeaves(n.l) + countLeaves(n.r);
  }
  const totalLeaves = countLeaves(root);
  const padX = 24;
  const usableW = svgW - padX * 2;

  function layout(
    node: TreeNode,
    depth: number,
    id: string,
    parentX?: number,
    parentY?: number,
    edgeLabel?: string
  ): number {
    let x: number;
    const y = levelY[Math.min(depth, levelY.length - 1)];
    if (node.leaf || !node.l || !node.r) {
      x = padX + ((leafCounter + 0.5) / totalLeaves) * usableW;
      leafCounter++;
    } else {
      const lx = layout(node.l, depth + 1, `${id}L`, undefined, undefined, '≤');
      const rx = layout(node.r, depth + 1, `${id}R`, undefined, undefined, '>');
      x = (lx + rx) / 2;
    }
    items.push({ id, node, x, y, depth, parentX, parentY, edgeLabel });
    return x;
  }

  layout(root, 0, '0');

  // Wire parent coordinates accurately using IDs
  const byId = new Map(items.map((it) => [it.id, it]));
  const edges: Array<{
    from: PositionedNode;
    to: PositionedNode;
    label: string;
  }> = [];
  items.forEach((it) => {
    if (it.id === '0') return;
    const parentId = it.id.slice(0, -1);
    const parent = byId.get(parentId);
    if (parent) {
      edges.push({
        from: parent,
        to: it,
        label: it.id.endsWith('L') ? 'True (≤)' : 'False (>)',
      });
    }
  });

  const selected = byId.get(selectedId) ?? byId.get('0')!;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Showing top 3 split levels of the baseline Decision Tree Regressor (full tree: depth=5, {TASK2_DATA.baselineModels.find((m) => m.key === 'decision_tree')?.leaves} leaves).
        </span>
        <span>Click any node to inspect split rule & MSE</span>
      </div>

      <div className="overflow-x-auto bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full min-w-[820px] h-auto"
          role="img"
          aria-label="Decision Tree Regressor split visualization"
        >
          {/* Edges */}
          {edges.map((e, i) => (
            <g key={i}>
              <line
                x1={e.from.x}
                y1={e.from.y + nodeH / 2}
                x2={e.to.x}
                y2={e.to.y - nodeH / 2}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth={1.5}
              />
              <text
                x={(e.from.x + e.to.x) / 2}
                y={(e.from.y + e.to.y) / 2}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
              >
                {e.label.startsWith('True') ? '≤' : '>'}
              </text>
            </g>
          ))}

          {/* Nodes */}
          {items.map((item) => {
            const { node, x, y, id } = item;
            const isSelected = id === selectedId;
            const isLeaf = node.leaf;
            const featName = node.f !== undefined ? FEAT_NAMES[node.f] : '';
            const priceUsd = Math.round(node.val * 100000);

            return (
              <g
                key={id}
                transform={`translate(${x - nodeW / 2}, ${y - nodeH / 2})`}
                onClick={() => setSelectedId(id)}
                className="cursor-pointer"
              >
                <rect
                  width={nodeW}
                  height={nodeH}
                  rx={8}
                  className={
                    isSelected
                      ? 'fill-blue-50 dark:fill-blue-950 stroke-blue-700 dark:stroke-blue-400'
                      : isLeaf
                      ? 'fill-emerald-50/70 dark:fill-emerald-950/40 stroke-emerald-300 dark:stroke-emerald-800'
                      : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
                  }
                  strokeWidth={isSelected ? 2 : 1}
                />
                <text
                  x={nodeW / 2}
                  y={17}
                  textAnchor="middle"
                  className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-semibold"
                >
                  {isLeaf
                    ? node.truncated
                      ? `Subtree · $${Math.round(priceUsd / 1000)}k`
                      : `Leaf · $${Math.round(priceUsd / 1000)}k`
                    : `${featName} ≤ ${node.t?.toFixed(2)}`}
                </text>
                <text
                  x={nodeW / 2}
                  y={33}
                  textAnchor="middle"
                  className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-mono"
                >
                  avg ${priceUsd.toLocaleString()}
                </text>
                <text
                  x={nodeW / 2}
                  y={46}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
                >
                  n={node.n.toLocaleString()} · mse={node.mse.toFixed(2)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector */}
      <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <p className="text-slate-500 dark:text-slate-400">Node Rule</p>
          <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {selected.node.leaf
              ? selected.node.truncated
                ? 'Continues below depth 3'
                : 'Terminal Leaf'
              : `${FEAT_NAMES[selected.node.f!]} ≤ ${selected.node.t}`}
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Node Mean Price</p>
          <p className="font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums mt-0.5">
            ${Math.round(selected.node.val * 100000).toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Training Samples</p>
          <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
            {selected.node.n.toLocaleString()} blocks
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Within-Node MSE</p>
          <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
            {selected.node.mse.toFixed(4)}
          </p>
        </div>
      </div>
    </div>
  );
};
