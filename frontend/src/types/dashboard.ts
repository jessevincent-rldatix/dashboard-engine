export interface DashboardSummary {
  id: string;
  title: string;
  route: string;
  icon: string;
  description: string;
}

export interface DashboardConfig {
  id: string;
  title: string;
  route: string;
  apiPath: string;
  icon: string;
  description: string;
  filters: FilterConfig[];
  datasource: DatasourceConfig;
  cards: CardConfig[];
  charts: ChartConfig[];
  layout: LayoutSection[];
}

export interface FilterConfig {
  id: string;
  type: "date-range" | "multi-select";
  label: string;
  field: string;
  sourceTable?: string;
  dependsOn?: string;
  presets?: string[];
}

export interface DatasourceConfig {
  primaryTable: string;
  joins: JoinConfig[];
  customerFilter?: { table: string; field: string };
  baseFilter?: string;
}

export interface JoinConfig {
  table: string;
  alias: string;
  on: string;
}

export interface CardConfig {
  id: string;
  title: string;
  metric: string;
  filter?: string;
  format: "number" | "percentage";
}

export interface ChartConfig {
  id: string;
  type: "line" | "horizontal-bar" | "vertical-bar" | "heatmap";
  title: string;
  width: "full" | "half";
  x?: { field: string; label: string };
  y?: { field: string; label: string };
  value?: { field: string };
  showPercentage: boolean;
  query: {
    select: string;
    groupBy: string;
    orderBy: string;
    where?: string;
  };
}

export interface LayoutSection {
  type: "cards" | "chart" | "chart-grid";
  items: string[];
  columns: number;
}

export interface CardResult {
  id: string;
  title: string;
  value: string;
  format: string;
}

export interface ChartResult {
  id: string;
  title: string;
  type: string;
  width: string;
  x?: { field: string; label: string };
  y?: { field: string; label: string };
  value?: { field: string };
  showPercentage: boolean;
  data: Record<string, unknown>[];
}

export interface DashboardDataResponse {
  cards: CardResult[];
  charts: ChartResult[];
}

export type FilterState = Record<string, string>;
