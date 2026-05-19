import { useState, useEffect, useCallback } from "react";
import { Header } from "./components/Header";
import { Sidebar } from "./components/Sidebar";
import { DashboardRenderer } from "./components/DashboardRenderer";
import { useDashboard } from "./hooks/useDashboard";
import { fetchDashboards } from "./api/dashboardApi";
import type { DashboardSummary } from "./types/dashboard";

const CUSTOMER_CODE = import.meta.env.VITE_CUSTOMER_CODE || "demo";

function getHashDashboardId(): string {
  const hash = window.location.hash.replace("#/", "").replace("#", "");
  return hash || "";
}

function App() {
  const [dashboards, setDashboards] = useState<DashboardSummary[]>([]);
  const [activeDashboardId, setActiveDashboardId] = useState(getHashDashboardId);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const selectDashboard = useCallback((id: string) => {
    setActiveDashboardId(id);
    window.location.hash = `#/${id}`;
  }, []);

  useEffect(() => {
    fetchDashboards().then((list) => {
      setDashboards(list);
      const hashId = getHashDashboardId();
      if (hashId && list.some((d) => d.id === hashId)) {
        setActiveDashboardId(hashId);
      } else if (list.length > 0 && !activeDashboardId) {
        selectDashboard(list[0].id);
      }
    });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const id = getHashDashboardId();
      if (id) setActiveDashboardId(id);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const {
    config,
    filterOptions,
    dashboardData,
    isLoading,
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount,
  } = useDashboard(activeDashboardId, CUSTOMER_CODE);

  return (
    <div className="w-full h-screen flex flex-col overflow-hidden">
      <Header onToggleSidebar={() => setSidebarOpen((o) => !o)} />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar
          dashboards={dashboards}
          activeDashboardId={activeDashboardId}
          onSelect={selectDashboard}
          open={sidebarOpen}
        />
        <main className="flex-1 min-h-0 overflow-y-auto p-4 md:p-8">
          {config ? (
            <DashboardRenderer
              config={config}
              data={dashboardData}
              filterOptions={filterOptions}
              filterState={filters}
              onFilterChange={updateFilter}
              onClearFilters={clearFilters}
              activeFilterCount={activeFilterCount}
              isLoading={isLoading}
            />
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
              {activeDashboardId
                ? "Loading dashboard..."
                : "Select a dashboard"}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
