namespace DashboardEngine.Models;

public class DashboardRoot
{
    public DashboardConfig Dashboard { get; set; } = new();
}

public class DashboardConfig
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Route { get; set; } = "";
    public string ApiPath { get; set; } = "";
    public string Icon { get; set; } = "";
    public string Description { get; set; } = "";
    public List<FilterConfig> Filters { get; set; } = [];
    public DatasourceConfig Datasource { get; set; } = new();
    public List<CardConfig> Cards { get; set; } = [];
    public List<ChartConfig> Charts { get; set; } = [];
    public List<LayoutSection> Layout { get; set; } = [];
}

public class FilterConfig
{
    public string Id { get; set; } = "";
    public string Type { get; set; } = "";
    public string Label { get; set; } = "";
    public string Field { get; set; } = "";
    public string? SourceTable { get; set; }
    public string? DependsOn { get; set; }
    public List<string> Presets { get; set; } = [];
}

public class DatasourceConfig
{
    public string PrimaryTable { get; set; } = "";
    public List<JoinConfig> Joins { get; set; } = [];
    public CustomerFilterConfig? CustomerFilter { get; set; }
    public string? BaseFilter { get; set; }
}

public class JoinConfig
{
    public string Table { get; set; } = "";
    public string Alias { get; set; } = "";
    public string On { get; set; } = "";
}

public class CustomerFilterConfig
{
    public string Table { get; set; } = "";
    public string Field { get; set; } = "";
}

public class CardConfig
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Metric { get; set; } = "";
    public string? Filter { get; set; }
    public string Format { get; set; } = "number";
}

public class ChartConfig
{
    public string Id { get; set; } = "";
    public string Type { get; set; } = "";
    public string Title { get; set; } = "";
    public string Width { get; set; } = "full";
    public AxisConfig? X { get; set; }
    public AxisConfig? Y { get; set; }
    public ValueConfig? Value { get; set; }
    public bool ShowPercentage { get; set; }
    public ChartQueryConfig Query { get; set; } = new();
}

public class AxisConfig
{
    public string Field { get; set; } = "";
    public string Label { get; set; } = "";
}

public class ValueConfig
{
    public string Field { get; set; } = "";
}

public class ChartQueryConfig
{
    public string Select { get; set; } = "";
    public string GroupBy { get; set; } = "";
    public string OrderBy { get; set; } = "";
    public string? Where { get; set; }
}

public class LayoutSection
{
    public string Type { get; set; } = "";
    public List<string> Items { get; set; } = [];
    public int Columns { get; set; } = 1;
}
