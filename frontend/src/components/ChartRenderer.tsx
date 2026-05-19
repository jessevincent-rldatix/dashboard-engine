import { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card } from "../ui/card";
import type { ChartResult } from "../types/dashboard";

const COLORS = [
  "#10b981",
  "#3b82f6",
  "#ef4444",
  "#facc15",
  "#9ca3af",
  "#7e22ce",
  "#06b6d4",
  "#f97316",
];

interface ChartRendererProps {
  chart: ChartResult;
}

export function ChartRenderer({ chart }: ChartRendererProps) {
  const xField = chart.x?.field ?? "x";
  const yField = chart.y?.field ?? "y";

  if (chart.type === "heatmap") {
    return (
      <Card className="relative flex flex-col gap-4 p-6">
        <h3 className="text-sm font-semibold text-gray-700">{chart.title}</h3>
        <HeatmapChart chart={chart} />
      </Card>
    );
  }

  return (
    <Card className="relative flex flex-col gap-4 p-6">
      <h3 className="text-sm font-semibold text-gray-700">{chart.title}</h3>
      <div className="w-full">
        <ResponsiveContainer width="100%" height={300}>
          {renderChart(chart, xField, yField)}
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function HeatmapChart({ chart }: { chart: ChartResult }) {
  const [hoveredCell, setHoveredCell] = useState<{
    row: string;
    col: string;
    value: number;
    x: number;
    y: number;
  } | null>(null);

  const xField = chart.x?.field ?? "x";
  const yField = chart.y?.field ?? "y";
  const valueField = chart.value?.field ?? "events";

  const { rows, cols, matrix, maxVal } = useMemo(() => {
    const rowSet = new Map<string, number>();
    const colSet = new Map<string, number>();
    const grid = new Map<string, number>();
    let max = 0;

    for (const d of chart.data) {
      const row = String(d[yField] ?? "");
      const col = String(d[xField] ?? "");
      const val = Number(d[valueField] ?? 0);
      // Use sort key if available (e.g. event_day_of_week_num)
      const rowSortKey = d[`${yField}_num`] ?? d["event_day_of_week_num"];
      if (rowSortKey != null) rowSet.set(row, Number(rowSortKey));
      else if (!rowSet.has(row)) rowSet.set(row, rowSet.size);
      // Sort columns naturally (extract leading number if present, e.g. "Period 1: ...")
      if (!colSet.has(col)) {
        const numMatch = col.match(/(\d+)/);
        colSet.set(col, numMatch ? Number(numMatch[1]) : colSet.size + 1000);
      }
      grid.set(`${row}|${col}`, val);
      if (val > max) max = val;
    }

    const sortedRows = [...rowSet.entries()]
      .sort((a, b) => a[1] - b[1])
      .map(([name]) => name);

    const sortedCols = [...colSet.entries()]
      .sort((a, b) => a[1] - b[1])
      .map(([name]) => name);

    return {
      rows: sortedRows,
      cols: sortedCols,
      matrix: grid,
      maxVal: max,
    };
  }, [chart.data, xField, yField, valueField]);

  function intensity(value: number): string {
    if (maxVal === 0) return "rgb(243, 244, 246)";
    const t = value / maxVal;
    // Interpolate from gray-100 to emerald-500
    const r = Math.round(243 - t * (243 - 16));
    const g = Math.round(244 - t * (244 - 185));
    const b = Math.round(246 - t * (246 - 129));
    return `rgb(${r}, ${g}, ${b})`;
  }

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        {/* Column headers */}
        <div className="flex">
          <div className="w-28 shrink-0" />
          {cols.map((col) => (
            <div
              key={col}
              className="flex-1 min-w-[80px] text-center text-[11px] text-gray-500 font-medium pb-2 px-0.5 truncate"
              title={col}
            >
              {col}
            </div>
          ))}
        </div>

        {/* Rows */}
        {rows.map((row) => (
          <div key={row} className="flex items-center">
            <div
              className="w-28 shrink-0 text-xs text-gray-600 font-medium pr-3 text-right truncate"
              title={row}
            >
              {row}
            </div>
            {cols.map((col) => {
              const val = matrix.get(`${row}|${col}`) ?? 0;
              return (
                <div
                  key={col}
                  className="flex-1 min-w-[80px] h-10 m-[1px] rounded-sm cursor-default relative"
                  style={{ backgroundColor: intensity(val) }}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoveredCell({
                      row,
                      col,
                      value: val,
                      x: rect.left + rect.width / 2,
                      y: rect.top,
                    });
                  }}
                  onMouseLeave={() => setHoveredCell(null)}
                >
                  <div className="absolute inset-0 flex items-center justify-center text-[11px] font-medium text-gray-700/80">
                    {val > 0 ? val : ""}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {/* Legend */}
        <div className="flex items-center gap-2 mt-4 justify-end">
          <span className="text-[11px] text-gray-400">Low</span>
          <div className="flex h-3 rounded-sm overflow-hidden">
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
              <div
                key={t}
                className="w-6"
                style={{ backgroundColor: intensity(t * maxVal) }}
              />
            ))}
          </div>
          <span className="text-[11px] text-gray-400">High</span>
        </div>
      </div>

      {/* Tooltip */}
      {hoveredCell && (
        <div
          className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 pointer-events-none"
          style={{
            left: hoveredCell.x,
            top: hoveredCell.y - 8,
            transform: "translate(-50%, -100%)",
          }}
        >
          <div className="text-xs text-gray-500">
            {hoveredCell.row} &middot; {hoveredCell.col}
          </div>
          <div className="text-sm font-semibold text-gray-900">
            {hoveredCell.value.toLocaleString()} events
          </div>
        </div>
      )}
    </div>
  );
}

function renderChart(chart: ChartResult, xField: string, yField: string) {
  switch (chart.type) {
    case "line":
      return (
        <LineChart data={chart.data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey={xField}
            tick={{ fontSize: 12, fill: "#6b7280" }}
            axisLine={{ stroke: "#d1d5db" }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#6b7280" }}
            axisLine={{ stroke: "#d1d5db" }}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #e5e7eb",
              fontSize: 13,
            }}
          />
          <Line
            type="monotone"
            dataKey={yField}
            stroke={COLORS[0]}
            strokeWidth={2}
            dot={{ r: 3, fill: COLORS[0] }}
          />
        </LineChart>
      );

    case "horizontal-bar":
      return (
        <BarChart data={chart.data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            type="number"
            tick={{ fontSize: 12, fill: "#6b7280" }}
            axisLine={{ stroke: "#d1d5db" }}
          />
          <YAxis
            dataKey={yField}
            type="category"
            width={150}
            tick={{ fontSize: 12, fill: "#6b7280" }}
            axisLine={{ stroke: "#d1d5db" }}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #e5e7eb",
              fontSize: 13,
            }}
          />
          <Bar dataKey={xField} radius={[0, 4, 4, 0]}>
            {chart.data.map((_, index) => (
              <Cell key={index} fill={COLORS[index % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      );

    case "vertical-bar":
      return (
        <BarChart data={chart.data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey={xField}
            tick={{ fontSize: 12, fill: "#6b7280" }}
            axisLine={{ stroke: "#d1d5db" }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#6b7280" }}
            axisLine={{ stroke: "#d1d5db" }}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #e5e7eb",
              fontSize: 13,
            }}
          />
          <Bar dataKey={yField} radius={[4, 4, 0, 0]}>
            {chart.data.map((_, index) => (
              <Cell key={index} fill={COLORS[index % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      );

    default:
      return (
        <BarChart data={chart.data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey={xField} tick={{ fontSize: 12, fill: "#6b7280" }} />
          <YAxis tick={{ fontSize: 12, fill: "#6b7280" }} />
          <Tooltip />
          <Bar dataKey={yField} fill={COLORS[0]} />
        </BarChart>
      );
  }
}
