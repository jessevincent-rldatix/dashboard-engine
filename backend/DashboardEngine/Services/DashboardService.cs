using System.Text.Json;
using DashboardEngine.Models;

namespace DashboardEngine.Services;

public class DashboardService
{
    private readonly DashboardConfigLoader _configLoader;
    private readonly DashboardQueryBuilder _queryBuilder;
    private readonly DatabricksSqlService _sqlService;

    public DashboardService(
        DashboardConfigLoader configLoader,
        DashboardQueryBuilder queryBuilder,
        DatabricksSqlService sqlService)
    {
        _configLoader = configLoader;
        _queryBuilder = queryBuilder;
        _sqlService = sqlService;
    }

    public IEnumerable<DashboardSummary> ListDashboards()
    {
        return _configLoader.Dashboards.Values.Select(d => new DashboardSummary
        {
            Id = d.Id,
            Title = d.Title,
            Route = d.Route,
            Icon = d.Icon,
            Description = d.Description
        });
    }

    public DashboardConfig? GetDashboardConfig(string dashboardId)
    {
        return _configLoader.Dashboards.GetValueOrDefault(dashboardId);
    }

    public async Task<Dictionary<string, object>> GetFilterOptionsAsync(
        string dashboardId, string customerCode, CancellationToken ct = default)
    {
        var dashboard = GetDashboardOrThrow(dashboardId);
        var result = new Dictionary<string, object>();

        var tasks = dashboard.Filters
            .Where(f => f.Type == "multi-select")
            .Select(async filter =>
            {
                var sql = _queryBuilder.BuildFilterOptionsQuery(dashboard, filter, customerCode);
                var rows = await _sqlService.ExecuteQueryAsync(sql, ct);
                var values = rows.Select(r => r.Values.First().ToString()).ToList();
                return (filter.Id, Values: values);
            });

        foreach (var task in await Task.WhenAll(tasks))
        {
            result[task.Id] = task.Values;
        }

        // Add date range presets for date-range filters
        foreach (var filter in dashboard.Filters.Where(f => f.Type == "date-range"))
        {
            result[filter.Id] = new { presets = filter.Presets };
        }

        return result;
    }

    public async Task<DashboardDataResponse> GetDashboardDataAsync(
        string dashboardId, string customerCode,
        Dictionary<string, string>? filters = null, CancellationToken ct = default)
    {
        var dashboard = GetDashboardOrThrow(dashboardId);
        var response = new DashboardDataResponse();

        // Fetch cards and charts in parallel
        var cardTasks = dashboard.Cards.Select(async card =>
        {
            var sql = _queryBuilder.BuildCardQuery(dashboard, card, customerCode, filters);
            var rows = await _sqlService.ExecuteQueryAsync(sql, ct);
            var value = rows.FirstOrDefault()?.GetValueOrDefault("value");
            return new CardResult
            {
                Id = card.Id,
                Title = card.Title,
                Value = value?.ToString() ?? "0",
                Format = card.Format
            };
        });

        var chartTasks = dashboard.Charts.Select(async chart =>
        {
            var sql = _queryBuilder.BuildChartQuery(dashboard, chart, customerCode, filters);
            var rows = await _sqlService.ExecuteQueryAsync(sql, ct);
            return new ChartResult
            {
                Id = chart.Id,
                Title = chart.Title,
                Type = chart.Type,
                Width = chart.Width,
                X = chart.X,
                Y = chart.Y,
                Value = chart.Value,
                ShowPercentage = chart.ShowPercentage,
                Data = rows
            };
        });

        response.Cards = (await Task.WhenAll(cardTasks)).ToList();
        response.Charts = (await Task.WhenAll(chartTasks)).ToList();

        return response;
    }

    private DashboardConfig GetDashboardOrThrow(string dashboardId)
    {
        return _configLoader.Dashboards.GetValueOrDefault(dashboardId)
            ?? throw new KeyNotFoundException($"Dashboard '{dashboardId}' not found");
    }
}

public class DashboardSummary
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Route { get; set; } = "";
    public string Icon { get; set; } = "";
    public string Description { get; set; } = "";
}

public class DashboardDataResponse
{
    public List<CardResult> Cards { get; set; } = [];
    public List<ChartResult> Charts { get; set; } = [];
}

public class CardResult
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Value { get; set; } = "";
    public string Format { get; set; } = "number";
}

public class ChartResult
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Type { get; set; } = "";
    public string Width { get; set; } = "full";
    public AxisConfig? X { get; set; }
    public AxisConfig? Y { get; set; }
    public ValueConfig? Value { get; set; }
    public bool ShowPercentage { get; set; }
    public List<Dictionary<string, JsonElement>> Data { get; set; } = [];
}
