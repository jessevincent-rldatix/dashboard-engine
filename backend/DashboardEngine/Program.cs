using DashboardEngine.Services;
using DotNetEnv;

Env.Load();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Load dashboard YAML configs
var configLoader = new DashboardConfigLoader(
    LoggerFactory.Create(b => b.AddConsole()).CreateLogger<DashboardConfigLoader>());

var dashboardsPath = builder.Configuration["DashboardsPath"]
    ?? Path.Combine(Directory.GetCurrentDirectory(), "..", "..", "dashboards");

configLoader.LoadFromDirectory(Path.GetFullPath(dashboardsPath));

builder.Services.AddSingleton(configLoader);
builder.Services.AddSingleton(configLoader.Datasource);
builder.Services.AddSingleton<DashboardQueryBuilder>();
builder.Services.AddHttpClient<DatabricksSqlService>();
builder.Services.AddScoped<DashboardService>();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();

// --- API Endpoints ---

// List all dashboards
app.MapGet("/api/dashboards", (DashboardService svc) => svc.ListDashboards())
    .WithName("ListDashboards")
    .WithOpenApi();

// Get full dashboard config (consumed by frontend renderer)
app.MapGet("/api/dashboards/{dashboardId}/config", (string dashboardId, DashboardService svc) =>
{
    var config = svc.GetDashboardConfig(dashboardId);
    return config is null ? Results.NotFound() : Results.Ok(config);
})
.WithName("GetDashboardConfig")
.WithOpenApi();

// Get filter options for a dashboard
app.MapGet("/api/dashboards/{dashboardId}/{customerCode}/filters",
    async (string dashboardId, string customerCode, DashboardService svc, CancellationToken ct) =>
    {
        try
        {
            var filters = await svc.GetFilterOptionsAsync(dashboardId, customerCode, ct);
            return Results.Ok(filters);
        }
        catch (KeyNotFoundException)
        {
            return Results.NotFound();
        }
    })
.WithName("GetDashboardFilters")
.WithOpenApi();

// Get dashboard data with optional filters
app.MapPost("/api/dashboards/{dashboardId}/{customerCode}/data",
    async (string dashboardId, string customerCode,
           Dictionary<string, string>? filters,
           DashboardService svc, CancellationToken ct) =>
    {
        try
        {
            var data = await svc.GetDashboardDataAsync(dashboardId, customerCode, filters, ct);
            return Results.Ok(data);
        }
        catch (KeyNotFoundException)
        {
            return Results.NotFound();
        }
    })
.WithName("GetDashboardData")
.WithOpenApi();

// Health check
app.MapGet("/api/health", () => Results.Ok(new
{
    status = "healthy",
    dashboards = configLoader.Dashboards.Count
}));

app.Run();
