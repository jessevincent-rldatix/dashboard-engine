import { useState, useCallback } from "react";
import { useQuery } from "./useQuery";
import {
  fetchDashboardConfig,
  fetchDashboardData,
  fetchFilterOptions,
} from "../api/dashboardApi";
import type { FilterState } from "../types/dashboard";

export function useDashboard(dashboardId: string, customerCode: string) {
  const [filters, setFilters] = useState<FilterState>({});

  const config = useQuery(["dashboard-config", dashboardId], () =>
    fetchDashboardConfig(dashboardId)
  );

  const filterOptions = useQuery(
    ["filter-options", dashboardId, customerCode],
    () => fetchFilterOptions(dashboardId, customerCode)
  );

  const dashboardData = useQuery(
    ["dashboard-data", dashboardId, customerCode, JSON.stringify(filters)],
    () => fetchDashboardData(dashboardId, customerCode, filters)
  );

  const updateFilter = useCallback((filterId: string, value: string) => {
    setFilters((prev) => ({ ...prev, [filterId]: value }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
  }, []);

  const activeFilterCount = Object.values(filters).filter(
    (v) => v !== ""
  ).length;

  return {
    config: config.data,
    filterOptions: filterOptions.data,
    dashboardData: dashboardData.data,
    isLoading:
      config.isLoading || filterOptions.isLoading || dashboardData.isLoading,
    error: config.error || filterOptions.error || dashboardData.error,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount,
    refetch: dashboardData.refetch,
  };
}
