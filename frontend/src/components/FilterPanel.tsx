import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { SlidersHorizontal, X } from "lucide-react";
import type { FilterConfig, FilterState } from "../types/dashboard";

interface FilterPanelProps {
  filters: FilterConfig[];
  filterOptions: Record<string, unknown> | undefined;
  filterState: FilterState;
  onFilterChange: (filterId: string, value: string) => void;
  onClear: () => void;
  activeCount: number;
}

export function FilterPanel({
  filters,
  filterOptions,
  filterState,
  onFilterChange,
  onClear,
  activeCount,
}: FilterPanelProps) {
  return (
    <Card className="px-6 py-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={14} className="text-gray-500" />
          <span className="text-sm font-semibold text-gray-700">
            Filters
          </span>
          {activeCount > 0 && (
            <Badge variant="secondary" className="text-[11px]">
              {activeCount}
            </Badge>
          )}
        </div>
        {activeCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onClear} className="text-xs text-gray-500 hover:text-gray-700">
            <X size={12} />
            Clear all
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {filters.map((filter) => (
          <FilterControl
            key={filter.id}
            filter={filter}
            options={filterOptions}
            value={filterState[filter.id] ?? ""}
            onChange={(value) => onFilterChange(filter.id, value)}
          />
        ))}
      </div>

      {activeCount > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-gray-100">
          {filters
            .filter((f) => filterState[f.id])
            .map((f) => (
              <Badge key={f.id} variant="outline" className="gap-1 pr-1">
                <span className="text-gray-500 text-[10px]">{f.label}:</span>
                <span className="text-[11px]">{filterState[f.id]}</span>
                <button
                  type="button"
                  title={`Remove ${f.label} filter`}
                  onClick={() => onFilterChange(f.id, "")}
                  className="ml-0.5 rounded-full hover:bg-gray-100 p-0.5 cursor-pointer"
                >
                  <X size={10} />
                </button>
              </Badge>
            ))}
        </div>
      )}
    </Card>
  );
}

interface FilterControlProps {
  filter: FilterConfig;
  options: Record<string, unknown> | undefined;
  value: string;
  onChange: (value: string) => void;
}

function FilterControl({ filter, options, value, onChange }: FilterControlProps) {
  const selectId = `filter-${filter.id}`;
  const selectClasses =
    "h-9 w-full rounded-md border border-gray-200 bg-white px-3 py-1 text-sm text-gray-700 focus:outline-none focus:border-gray-400 focus:ring-1 focus:ring-gray-200";

  if (filter.type === "date-range") {
    const presets = filter.presets ?? [];
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={selectId} className="text-xs font-medium text-gray-500">
          {filter.label}
        </label>
        <select
          id={selectId}
          className={selectClasses}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">All</option>
          {presets.map((preset) => (
            <option key={preset} value={preset}>
              {preset}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (filter.type === "multi-select") {
    const optionValues = (options?.[filter.id] as string[]) ?? [];
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={selectId} className="text-xs font-medium text-gray-500">
          {filter.label}
        </label>
        <select
          id={selectId}
          className={selectClasses}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">All</option>
          {optionValues.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return null;
}
