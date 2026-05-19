# Transforms & Processors Proposal

This document outlines recommendations for extending the YAML dashboard framework to handle business logic, data cleanup, and statistical calculations that go beyond what raw SQL can provide.

## Problem

Some dashboards need post-query processing:

- **Data cleanup:** Filtering null/empty values, capping outliers, deduplication
- **Derived fields:** Percentages, running averages, period-over-period change
- **Statistical analysis:** SPC control limits (mean ± 2σ/3σ), RAG status, trend detection
- **Complex structures:** Heinrich's Triangle, KPI trend cards with sentiment, risk scorecards

The current framework passes SQL results directly to the frontend. We need a way to insert logic between the query and the response without abandoning the config-driven approach.

## Proposed Approach: Three Layers

### Layer 1: Declarative Transforms (YAML-only, no code)

Simple, reusable post-query operations defined directly in the dashboard YAML. The backend ships with a built-in library of transform types.

#### Example YAML

```yaml
charts:
  - id: events-by-department
    type: horizontal-bar
    query:
      select: "loc.department as name, COUNT(DISTINCT main.event_id) as events"
      group_by: "loc.department"
      order_by: "events DESC"
    transforms:
      - type: filter-nulls
        fields: [name]
      - type: add-percentage
        value_field: events
        output_field: percentage
      - type: top-n
        count: 15
        other_label: "Other"    # Aggregates remaining rows into "Other"
```

#### Recommended Built-in Transforms

| Transform | Purpose | Params |
|-----------|---------|--------|
| `filter-nulls` | Remove rows where specified fields are null/empty | `fields` |
| `filter-rows` | Remove rows matching a condition | `field`, `operator`, `value` |
| `add-percentage` | Add a percentage column based on a value field | `value_field`, `output_field` |
| `top-n` | Keep only top N rows, optionally aggregate rest | `count`, `sort_field`, `other_label` |
| `running-average` | Compute rolling average over a window | `value_field`, `window`, `output_field` |
| `fill-gaps` | Fill missing time periods with zero values | `time_field`, `value_field`, `granularity` |
| `round` | Round numeric fields to N decimal places | `fields`, `decimals` |
| `rename` | Rename columns in output | `mapping: { old: new }` |
| `sort` | Re-sort rows by field(s) | `fields`, `direction` |
| `cap-date` | Exclude rows with future dates | `field` |
| `deduplicate` | Remove duplicate rows by key | `key_fields` |

#### Backend Implementation

```csharp
public interface ITransform
{
    List<Dictionary<string, JsonElement>> Apply(
        List<Dictionary<string, JsonElement>> rows,
        TransformConfig config);
}

// Registered at startup
transformRegistry.Register("filter-nulls", new FilterNullsTransform());
transformRegistry.Register("add-percentage", new AddPercentageTransform());
transformRegistry.Register("top-n", new TopNTransform());
// ...

// Applied in DashboardService after query execution
foreach (var transform in chart.Transforms)
{
    rows = transformRegistry.Get(transform.Type).Apply(rows, transform);
}
```

### Layer 2: Named Processors (code-backed, YAML-referenced)

For complex business logic that can't be expressed as simple row transforms. Each processor is a C# class that receives raw query results + parameters and returns a fully shaped response.

#### Example YAML

```yaml
charts:
  - id: spc-weekly
    type: custom
    title: "Weekly SPC Control Chart"
    processor: spc-control-chart
    params:
      sigma_levels: [2, 3]
      use_median: false
    query:
      select: "department, unit, event_type, week, week_text, incidents"
      group_by: "department, unit, event_type, week, week_text"
      order_by: "department, unit, event_type, week"

  - id: kpi-cards
    type: custom
    processor: kpi-trend-calculator
    params:
      current_period: "Last 30 Days"
      prior_period: "Prior 30 Days"
    query:
      select: >
        COUNT(DISTINCT event_id) AS total_events,
        COUNT(DISTINCT CASE WHEN is_patient_harm = true THEN event_id END) AS patient_harm
      # ...
```

#### Backend Implementation

```csharp
public interface IProcessor
{
    object Process(
        List<Dictionary<string, JsonElement>> rows,
        Dictionary<string, object> parameters);
}

public class SpcProcessor : IProcessor
{
    public object Process(
        List<Dictionary<string, JsonElement>> rows,
        Dictionary<string, object> parameters)
    {
        var sigmaLevels = (List<int>)parameters["sigma_levels"];

        // Group by department/unit/event_type
        // Calculate mean, standard deviation
        // Compute control limits (mean ± Nσ)
        // Assign RAG status per data point
        // Return shaped SPC response
    }
}

public class KpiTrendProcessor : IProcessor
{
    public object Process(
        List<Dictionary<string, JsonElement>> rows,
        Dictionary<string, object> parameters)
    {
        // Compare current vs prior period
        // Calculate % change
        // Determine trend direction (up/down/flat)
        // Assign sentiment (positive/negative/neutral)
        // Return KPI trend cards
    }
}

public class HeinrichTriangleProcessor : IProcessor
{
    // Bucket events into severity tiers
    // Calculate ratios between tiers
    // Return triangle-shaped data structure
}
```

#### Registration

```csharp
// In Program.cs
builder.Services.AddSingleton<ProcessorRegistry>(sp =>
{
    var registry = new ProcessorRegistry();
    registry.Register("spc-control-chart", new SpcProcessor());
    registry.Register("kpi-trend-calculator", new KpiTrendProcessor());
    registry.Register("heinrich-triangle", new HeinrichTriangleProcessor());
    registry.Register("department-scorecard", new DepartmentScorecardProcessor());
    registry.Register("reporting-culture", new ReportingCultureProcessor());
    return registry;
});
```

### Layer 3: Frontend Transforms (display-layer only)

For presentation concerns that don't affect the data — label formatting, color mapping, conditional styling. These run in the browser after receiving API data.

#### Example YAML

```yaml
charts:
  - id: events-timeline
    type: line
    client_transforms:
      - type: format-label
        field: event_month
        template: "{event_month} '{event_year}"   # "January '24"
      - type: conditional-color
        field: events
        rules:
          - condition: "> 500"
            color: "#ef4444"
          - condition: "> 200"
            color: "#f59e0b"
          - default: "#10b981"
```

#### Frontend Implementation

```typescript
type ClientTransform = {
  type: string;
  [key: string]: unknown;
};

const clientTransforms: Record<string, (data: any[], config: any) => any[]> = {
  "format-label": (data, config) =>
    data.map((row) => ({
      ...row,
      [config.field]: config.template.replace(
        /\{(\w+)\}/g,
        (_, key) => row[key]
      ),
    })),
  "conditional-color": (data, config) =>
    data.map((row) => ({
      ...row,
      _color: evaluateColorRules(row[config.field], config.rules),
    })),
};
```

## Recommended Implementation Order

### Phase 1: Declarative Transforms
- `filter-nulls`, `add-percentage`, `top-n`, `round`, `sort`
- Covers the "data isn't clean" problem immediately
- Zero code per dashboard, fast iteration
- Estimated effort: 1-2 days

### Phase 2: Named Processors
- Start with `spc-control-chart` and `kpi-trend-calculator`
- These unlock the SPC Control and KPI Trends dashboards
- Each processor is a self-contained class with unit tests
- Estimated effort: 1 day per processor

### Phase 3: Frontend Transforms
- `format-label`, `conditional-color`
- Nice-to-have for polishing, not a blocker
- Estimated effort: 0.5 days

## Design Principles

1. **Declarative first** — If it can be expressed in YAML, it should be
2. **Named processors are escape hatches, not the default** — They require code changes and deployment
3. **Transforms are composable** — Chain multiple transforms; order matters
4. **Processors own their output shape** — They can return any structure, the frontend custom component knows how to render it
5. **All three layers are optional** — A dashboard with clean SQL needs none of them

## Migration Path

Existing analytics dashboards from `interactive-insight-rs-backend` could be migrated incrementally:

| Dashboard | Approach |
|-----------|----------|
| Summary | Layer 1 only (filter-nulls, add-percentage) |
| Risk Manager | Layer 1 only |
| Medication Events | Layer 1 only |
| Closed Within 30 | Already working, Layer 1 for polish |
| Workplace Violence | Already working, Layer 1 for polish |
| SPC Control | Layer 2 processor (`spc-control-chart`) |
| Severity & Harm | Layer 2 processor (`heinrich-triangle`) |
| KPI Trends | Layer 2 processor (`kpi-trend-calculator`) |
| Contributing Factors | Layer 1 only |
| Demographics | Layer 1 only |
| Falls | Layer 1 + Layer 2 for risk factor analysis |
| Department Scorecard | Layer 2 processor (`department-scorecard`) |
| Reporting Culture | Layer 2 processor (`reporting-culture`) |
| Time to Close | Layer 1 only (distribution bucketing is in SQL) |
| Location Drilldown | Layer 1 only |
