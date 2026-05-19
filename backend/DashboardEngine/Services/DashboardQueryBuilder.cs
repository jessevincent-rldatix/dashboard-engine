using System.Text;
using DashboardEngine.Models;

namespace DashboardEngine.Services;

public class DashboardQueryBuilder
{
    private readonly SharedDatasource _datasource;

    public DashboardQueryBuilder(SharedDatasource datasource)
    {
        _datasource = datasource;
    }

    public string BuildCardQuery(DashboardConfig dashboard, CardConfig card, string customerCode, Dictionary<string, string>? filters = null)
    {
        var sb = new StringBuilder();
        var fqTable = FullyQualifiedTable(dashboard.Datasource.PrimaryTable);

        sb.Append($"SELECT {card.Metric} as value FROM {fqTable} AS main");
        AppendJoins(sb, dashboard);
        AppendWhere(sb, dashboard, customerCode, filters, card.Filter);

        return sb.ToString();
    }

    public string BuildChartQuery(DashboardConfig dashboard, ChartConfig chart, string customerCode, Dictionary<string, string>? filters = null)
    {
        var sb = new StringBuilder();
        var fqTable = FullyQualifiedTable(dashboard.Datasource.PrimaryTable);

        sb.Append($"SELECT {chart.Query.Select} FROM {fqTable} AS main");
        AppendJoins(sb, dashboard);
        AppendWhere(sb, dashboard, customerCode, filters, chart.Query.Where);

        if (!string.IsNullOrEmpty(chart.Query.GroupBy))
            sb.Append($" GROUP BY {chart.Query.GroupBy}");

        if (!string.IsNullOrEmpty(chart.Query.OrderBy))
            sb.Append($" ORDER BY {chart.Query.OrderBy}");

        return sb.ToString();
    }

    public string BuildFilterOptionsQuery(DashboardConfig dashboard, FilterConfig filter, string customerCode)
    {
        var table = filter.SourceTable ?? dashboard.Datasource.PrimaryTable;
        var fqTable = FullyQualifiedTable(table);

        return $"SELECT DISTINCT {Sanitize(filter.Field)} FROM {fqTable} ORDER BY {Sanitize(filter.Field)}";
    }

    private void AppendJoins(StringBuilder sb, DashboardConfig dashboard)
    {
        foreach (var join in dashboard.Datasource.Joins)
        {
            var fqJoinTable = FullyQualifiedTable(join.Table);
            sb.Append($" INNER JOIN {fqJoinTable} AS {Sanitize(join.Alias)} ON main.{join.On}");
        }
    }

    private void AppendWhere(StringBuilder sb, DashboardConfig dashboard, string customerCode, Dictionary<string, string>? filters, string? extraWhere)
    {
        var conditions = new List<string>();

        // Base filter from dashboard config (e.g. "general_event_type = 'Workplace Violence'")
        if (!string.IsNullOrEmpty(dashboard.Datasource.BaseFilter))
            conditions.Add(dashboard.Datasource.BaseFilter);

        // Extra where clause from card/chart
        if (!string.IsNullOrEmpty(extraWhere))
            conditions.Add(extraWhere);

        // Applied filters from request
        if (filters != null)
        {
            foreach (var (key, value) in filters)
            {
                if (string.IsNullOrEmpty(value)) continue;

                var filterConfig = dashboard.Filters.FirstOrDefault(f => f.Id == key);
                if (filterConfig == null) continue;

                if (filterConfig.Type == "date-range")
                {
                    AppendDateFilter(conditions, filterConfig, value);
                }
                else if (filterConfig.Type == "multi-select")
                {
                    var values = value.Split(',', StringSplitOptions.RemoveEmptyEntries)
                        .Select(v => $"'{Sanitize(v.Trim())}'");
                    conditions.Add($"{Sanitize(filterConfig.Field)} IN ({string.Join(", ", values)})");
                }
            }
        }

        if (conditions.Count > 0)
            sb.Append($" WHERE {string.Join(" AND ", conditions)}");
    }

    private static void AppendDateFilter(List<string> conditions, FilterConfig filter, string value)
    {
        var field = Sanitize(filter.Field);
        switch (value)
        {
            case "Last 30 Days":
                conditions.Add($"{field} >= DATEADD(DAY, -30, CURRENT_DATE()) AND {field} <= CURRENT_DATE()");
                break;
            case "Last 90 Days":
                conditions.Add($"{field} >= DATEADD(DAY, -90, CURRENT_DATE()) AND {field} <= CURRENT_DATE()");
                break;
            case "Last 12 Months":
                conditions.Add($"{field} >= DATEADD(MONTH, -12, CURRENT_DATE()) AND {field} <= CURRENT_DATE()");
                break;
            case "YTD":
                conditions.Add($"{field} >= DATE_TRUNC('YEAR', CURRENT_DATE()) AND {field} <= CURRENT_DATE()");
                break;
            default:
                // Assume custom date range: "start,end"
                var parts = value.Split(',');
                if (parts.Length == 2)
                {
                    conditions.Add($"{Sanitize(filter.Field)} >= '{Sanitize(parts[0].Trim())}'");
                    conditions.Add($"{Sanitize(filter.Field)} <= '{Sanitize(parts[1].Trim())}'");
                }
                break;
        }
    }

    private string FullyQualifiedTable(string table)
    {
        return $"`{Sanitize(_datasource.Catalog)}`.{Sanitize(_datasource.Schema)}.{Sanitize(table)}";
    }

    private static string Sanitize(string input)
    {
        // Remove potentially dangerous characters
        return input.Replace("'", "").Replace(";", "").Replace("--", "");
    }
}
