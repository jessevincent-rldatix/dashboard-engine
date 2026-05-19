import axios from "axios";
import type {
  DashboardSummary,
  DashboardConfig,
  DashboardDataResponse,
  FilterState,
} from "../types/dashboard";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000",
});

export async function fetchDashboards(): Promise<DashboardSummary[]> {
  const { data } = await api.get("/api/dashboards");
  return data;
}

export async function fetchDashboardConfig(
  dashboardId: string
): Promise<DashboardConfig> {
  const { data } = await api.get(`/api/dashboards/${dashboardId}/config`);
  return data;
}

export async function fetchFilterOptions(
  dashboardId: string,
  customerCode: string
): Promise<Record<string, unknown>> {
  const { data } = await api.get(
    `/api/dashboards/${dashboardId}/${customerCode}/filters`
  );
  return data;
}

export async function fetchDashboardData(
  dashboardId: string,
  customerCode: string,
  filters?: FilterState
): Promise<DashboardDataResponse> {
  const { data } = await api.post(
    `/api/dashboards/${dashboardId}/${customerCode}/data`,
    filters ?? {}
  );
  return data;
}
