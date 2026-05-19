import type { DashboardSummary } from "../types/dashboard";
import { cn } from "../lib/utils";
import {
  ShieldAlert,
  Clock,
  AlertTriangle,
  LayoutDashboard,
} from "lucide-react";

const iconMap: Record<string, React.ComponentType<{ size?: number }>> = {
  ShieldAlert,
  Clock,
  AlertTriangle,
  LayoutDashboard,
};

interface SidebarProps {
  dashboards: DashboardSummary[];
  activeDashboardId: string;
  onSelect: (id: string) => void;
  open: boolean;
}

export function Sidebar({
  dashboards,
  activeDashboardId,
  onSelect,
  open,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        "shrink-0 flex flex-col overflow-y-auto transition-all duration-200 bg-[var(--sidebar-bg)] h-[calc(100vh-60px)]",
        open ? "w-[255px]" : "w-0 overflow-hidden"
      )}
    >
      <div className="px-5 py-5 border-b border-gray-200/60">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Dashboards
        </h2>
      </div>
      <nav className="flex flex-col py-2 px-2 gap-0.5">
        {dashboards.map((d) => {
          const Icon = iconMap[d.icon] ?? LayoutDashboard;
          const isActive = d.id === activeDashboardId;
          return (
            <button
              type="button"
              key={d.id}
              className={cn(
                "sidebar-nav-item w-full text-left py-2.5 px-4 pl-3 border-l-[5px] border-transparent flex items-center gap-2.5 text-sm text-gray-600 rounded-r-md cursor-pointer",
                isActive && "active font-medium"
              )}
              onClick={() => onSelect(d.id)}
            >
              <Icon size={16} />
              <span>{d.title}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
