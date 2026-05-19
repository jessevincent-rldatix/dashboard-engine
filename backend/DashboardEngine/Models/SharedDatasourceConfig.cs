namespace DashboardEngine.Models;

public class SharedDatasourceRoot
{
    public SharedDatasource Datasource { get; set; } = new();
}

public class SharedDatasource
{
    public string Type { get; set; } = "";
    public string WorkspaceUrl { get; set; } = "";
    public string AccessToken { get; set; } = "";
    public string WarehouseId { get; set; } = "";
    public string Catalog { get; set; } = "";
    public string Schema { get; set; } = "";
    public int PollIntervalMs { get; set; } = 500;
    public int MaxPollAttempts { get; set; } = 60;
    public int TimeoutMs { get; set; } = 30000;
}
