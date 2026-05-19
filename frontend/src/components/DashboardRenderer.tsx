import { cn } from "../lib/utils";
import type {
  DashboardConfig,
  DashboardDataResponse,
  FilterState,
} from "../types/dashboard";
import { KpiCard } from "./KpiCard";
import { ChartRenderer } from "./ChartRenderer";
import { FilterPanel } from "./FilterPanel";
import { Skeleton } from "../ui/skeleton";
import { Card } from "../ui/card";

interface DashboardRendererProps {
  config: DashboardConfig;
  data: DashboardDataResponse | undefined;
  filterOptions: Record<string, unknown> | undefined;
  filterState: FilterState;
  onFilterChange: (filterId: string, value: string) => void;
  onClearFilters: () => void;
  activeFilterCount: number;
  isLoading: boolean;
}

export function DashboardRenderer({
  config,
  data,
  filterOptions,
  filterState,
  onFilterChange,
  onClearFilters,
  activeFilterCount,
  isLoading,
}: DashboardRendererProps) {
  return (
    <div className="flex flex-col gap-6 flex-1 min-h-0">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5 mb-2">
        <h1 className="text-2xl font-semibold text-gray-900">{config.title}</h1>
        <p className="text-sm text-gray-500">{config.description}</p>
      </div>

      {/* Filters */}
      <FilterPanel
        filters={config.filters}
        filterOptions={filterOptions}
        filterState={filterState}
        onFilterChange={onFilterChange}
        onClear={onClearFilters}
        activeCount={activeFilterCount}
      />

      {/* Loading */}
      {isLoading && <LoadingSkeleton config={config} />}

      {/* Data */}
      {!isLoading && data && (
        <div className="flex flex-col gap-6">
          {config.layout.map((section, idx) => (
            <LayoutSection key={idx} section={section} data={data} />
          ))}
        </div>
      )}

      {/* Error / No data */}
      {!isLoading && !data && (
        <Card className="flex items-center justify-center h-48">
          <p className="text-gray-400 text-sm">No data available</p>
        </Card>
      )}
    </div>
  );
}

function LoadingSkeleton({ config }: { config: DashboardConfig }) {
  return (
    <div className="flex flex-col gap-6">
      {/* Card skeletons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {config.cards.map((c) => (
          <Skeleton key={c.id} className="h-32 rounded-lg" />
        ))}
      </div>
      {/* Chart skeletons */}
      <Skeleton className="h-[340px] rounded-lg" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-[340px] rounded-lg" />
        <Skeleton className="h-[340px] rounded-lg" />
      </div>
    </div>
  );
}

interface LayoutSectionProps {
  section: { type: string; items: string[]; columns: number };
  data: DashboardDataResponse;
}

const gridColsClass: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 lg:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

function LayoutSection({ section, data }: LayoutSectionProps) {
  if (section.type === "cards") {
    const cards = data.cards.filter((c) => section.items.includes(c.id));
    return (
      <div className={cn("grid gap-4", gridColsClass[section.columns] ?? "grid-cols-1")}>
        {cards.map((card) => (
          <KpiCard key={card.id} card={card} />
        ))}
      </div>
    );
  }

  if (section.type === "chart" || section.type === "chart-grid") {
    const charts = data.charts.filter((c) => section.items.includes(c.id));
    const cols = section.type === "chart-grid" ? section.columns : 1;
    return (
      <div className={cn("grid gap-4", gridColsClass[cols] ?? "grid-cols-1")}>
        {charts.map((chart) => (
          <ChartRenderer key={chart.id} chart={chart} />
        ))}
      </div>
    );
  }

  return null;
}
