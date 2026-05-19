using DashboardEngine.Models;
using YamlDotNet.Serialization;
using YamlDotNet.Serialization.NamingConventions;

namespace DashboardEngine.Services;

public class DashboardConfigLoader
{
    private readonly Dictionary<string, DashboardConfig> _dashboards = new();
    private SharedDatasource? _datasource;
    private readonly ILogger<DashboardConfigLoader> _logger;

    public DashboardConfigLoader(ILogger<DashboardConfigLoader> logger)
    {
        _logger = logger;
    }

    public IReadOnlyDictionary<string, DashboardConfig> Dashboards => _dashboards;
    public SharedDatasource Datasource => _datasource
        ?? throw new InvalidOperationException("Datasource not loaded");

    public void LoadFromDirectory(string path)
    {
        var deserializer = new DeserializerBuilder()
            .WithNamingConvention(UnderscoredNamingConvention.Instance)
            .IgnoreUnmatchedProperties()
            .Build();

        // Load shared datasource config
        var datasourcePath = Path.Combine(path, "datasource.yaml");
        if (File.Exists(datasourcePath))
        {
            var raw = File.ReadAllText(datasourcePath);
            var resolved = EnvVarResolver.Resolve(raw);
            var root = deserializer.Deserialize<SharedDatasourceRoot>(resolved);
            _datasource = root.Datasource;
            _logger.LogInformation("Loaded datasource config from {Path}", datasourcePath);
        }

        // Load dashboard configs
        var yamlFiles = Directory.GetFiles(path, "*.yaml")
            .Where(f => !Path.GetFileName(f).Equals("datasource.yaml", StringComparison.OrdinalIgnoreCase));

        foreach (var file in yamlFiles)
        {
            try
            {
                var raw = File.ReadAllText(file);
                var resolved = EnvVarResolver.ResolveOptional(raw) ?? raw;
                var root = deserializer.Deserialize<DashboardRoot>(resolved);
                var dashboard = root.Dashboard;

                _dashboards[dashboard.Id] = dashboard;
                _logger.LogInformation("Loaded dashboard '{Id}' from {File}", dashboard.Id, file);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to load dashboard from {File}", file);
            }
        }

        _logger.LogInformation("Loaded {Count} dashboard(s)", _dashboards.Count);
    }
}
