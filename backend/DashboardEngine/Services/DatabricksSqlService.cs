using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using DashboardEngine.Models;

namespace DashboardEngine.Services;

public class DatabricksSqlService
{
    private readonly HttpClient _httpClient;
    private readonly SharedDatasource _datasource;
    private readonly ILogger<DatabricksSqlService> _logger;

    public DatabricksSqlService(HttpClient httpClient, SharedDatasource datasource, ILogger<DatabricksSqlService> logger)
    {
        _httpClient = httpClient;
        _datasource = datasource;
        _logger = logger;

        _httpClient.BaseAddress = new Uri(datasource.WorkspaceUrl.TrimEnd('/'));
        _httpClient.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", datasource.AccessToken);
    }

    public async Task<List<Dictionary<string, JsonElement>>> ExecuteQueryAsync(string sql, CancellationToken ct = default)
    {
        _logger.LogDebug("Executing SQL: {Sql}", sql);

        var request = new
        {
            warehouse_id = _datasource.WarehouseId,
            statement = sql,
            wait_timeout = $"{_datasource.TimeoutMs / 1000}s",
            disposition = "INLINE",
            format = "JSON_ARRAY"
        };

        var content = new StringContent(
            JsonSerializer.Serialize(request),
            Encoding.UTF8,
            "application/json");

        var response = await _httpClient.PostAsync("/api/2.0/sql/statements", content, ct);
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync(ct);
        var result = JsonSerializer.Deserialize<DatabricksResponse>(json);

        if (result?.Status?.State == "FAILED")
            throw new InvalidOperationException(
                $"Databricks query failed: {result.Status.Error?.Message}");

        // Poll if pending
        if (result?.Status?.State == "PENDING" || result?.Status?.State == "RUNNING")
        {
            result = await PollForResultAsync(result.StatementId!, ct);
        }

        return ParseResult(result);
    }

    private async Task<DatabricksResponse?> PollForResultAsync(string statementId, CancellationToken ct)
    {
        for (var i = 0; i < _datasource.MaxPollAttempts; i++)
        {
            await Task.Delay(_datasource.PollIntervalMs, ct);

            var response = await _httpClient.GetAsync($"/api/2.0/sql/statements/{statementId}", ct);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync(ct);
            var result = JsonSerializer.Deserialize<DatabricksResponse>(json);

            if (result?.Status?.State == "SUCCEEDED") return result;
            if (result?.Status?.State == "FAILED")
                throw new InvalidOperationException(
                    $"Databricks query failed: {result.Status.Error?.Message}");
        }

        throw new TimeoutException("Databricks query timed out");
    }

    private static List<Dictionary<string, JsonElement>> ParseResult(DatabricksResponse? result)
    {
        var rows = new List<Dictionary<string, JsonElement>>();
        if (result?.Manifest?.Schema?.Columns == null || result.Result?.DataArray == null)
            return rows;

        var columns = result.Manifest.Schema.Columns;

        foreach (var row in result.Result.DataArray)
        {
            var dict = new Dictionary<string, JsonElement>();
            for (var i = 0; i < columns.Count && i < row.Count; i++)
            {
                dict[columns[i].Name] = row[i];
            }
            rows.Add(dict);
        }

        return rows;
    }
}

// Databricks SQL API response models
public class DatabricksResponse
{
    [JsonPropertyName("statement_id")]
    public string? StatementId { get; set; }

    [JsonPropertyName("status")]
    public DatabricksStatus? Status { get; set; }

    [JsonPropertyName("manifest")]
    public DatabricksManifest? Manifest { get; set; }

    [JsonPropertyName("result")]
    public DatabricksResult? Result { get; set; }
}

public class DatabricksStatus
{
    [JsonPropertyName("state")]
    public string? State { get; set; }

    [JsonPropertyName("error")]
    public DatabricksError? Error { get; set; }
}

public class DatabricksError
{
    [JsonPropertyName("message")]
    public string? Message { get; set; }
}

public class DatabricksManifest
{
    [JsonPropertyName("schema")]
    public DatabricksSchema? Schema { get; set; }
}

public class DatabricksSchema
{
    [JsonPropertyName("columns")]
    public List<DatabricksColumn> Columns { get; set; } = [];
}

public class DatabricksColumn
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = "";
}

public class DatabricksResult
{
    [JsonPropertyName("data_array")]
    public List<List<JsonElement>> DataArray { get; set; } = [];
}
