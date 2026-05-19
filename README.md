# Dashboard Engine

A YAML-driven dashboard framework that generates both backend API endpoints and frontend dashboard pages from a single configuration file.

## Overview

Instead of writing per-dashboard controllers, services, repositories, pages, and components, Dashboard Engine reads YAML config files and dynamically serves any number of dashboards through a generic API and renderer.

**Adding a new dashboard = adding one YAML file.** No code changes required.

## Architecture

```
dashboards/                      # YAML configs (shared source of truth)
├── datasource.yaml              # Databricks connection (uses ${ENV_VAR} for secrets)
├── risk-safety-summary.yaml     # Dashboard definition
├── closed-within-30.yaml
└── workplace-violence.yaml

backend/DashboardEngine/         # .NET 8 Web API
├── Program.cs                   # 4 generic endpoints serve ALL dashboards
├── Services/
│   ├── EnvVarResolver.cs        # Resolves ${ENV_VAR} from environment
│   ├── DashboardConfigLoader.cs # Loads all YAML at startup
│   ├── DashboardQueryBuilder.cs # Builds SQL from YAML definitions
│   ├── DatabricksSqlService.cs  # Executes queries against Databricks
│   └── DashboardService.cs      # Orchestrates filters, cards, charts

frontend/                        # React 19 + TypeScript + Tailwind + Recharts
└── src/
    ├── App.tsx                  # Hash-based routing + sidebar
    ├── api/dashboardApi.ts      # API client
    ├── hooks/useDashboard.ts    # Single hook drives any dashboard
    └── components/
        ├── DashboardRenderer.tsx # Renders layout from config
        ├── KpiCard.tsx          # KPI cards
        ├── ChartRenderer.tsx    # Line, bar, heatmap charts
        ├── FilterPanel.tsx      # Filter controls
        ├── Sidebar.tsx          # Navigation
        └── Header.tsx           # Top bar
```

## How It Works

1. Backend loads all `dashboards/*.yaml` files at startup
2. Frontend calls `GET /api/dashboards` to populate the sidebar
3. Clicking a dashboard fetches its config via `GET /api/dashboards/{id}/config`
4. Frontend renders filters, cards, and charts generically from that config
5. Data requests go to `POST /api/dashboards/{id}/{customerCode}/data` — the backend builds SQL from the YAML query definitions and executes against Databricks

## YAML Dashboard Schema

Each dashboard YAML defines:

- **Metadata** — id, title, route, icon, description
- **Filters** — date-range pickers and multi-select dropdowns
- **Datasource** — primary table, joins, base filters
- **Cards** — KPI metrics with SQL aggregations
- **Charts** — line, horizontal-bar, vertical-bar, heatmap with inline SQL queries
- **Layout** — grid arrangement of cards and charts

See the files in `dashboards/` for examples.

## Secrets

Secrets use `${ENV_VAR}` syntax in `datasource.yaml`. These are resolved at startup from environment variables. In production, env vars are populated by AWS Secrets Manager. The YAML files stay secret-free and safe to commit.

## Getting Started

### Backend

```bash
cd backend/DashboardEngine
cp .env.example .env
# Fill in Databricks credentials
dotnet run
```

### Frontend

```bash
cd frontend
cp .env.example .env.local
# Set VITE_API_BASE_URL to backend URL
npm install
npm run dev
```

### Verify

- `http://localhost:5001/api/dashboards` — lists all dashboards
- `http://localhost:5001/api/dashboards/risk-safety-summary/config` — returns config JSON
- `http://localhost:5173` — full UI

## Supported Chart Types

| Type | YAML value | Description |
|------|-----------|-------------|
| Line | `line` | Time series / trends |
| Horizontal Bar | `horizontal-bar` | Categorical comparison |
| Vertical Bar | `vertical-bar` | Distribution / histogram |
| Heatmap | `heatmap` | 2D cross-tabulation with color intensity |

## Tech Stack

- **Backend:** .NET 8, YamlDotNet, Databricks SQL REST API
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide icons
- **Styling:** shadcn/ui patterns (cva, cn, Radix primitives)
