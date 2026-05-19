using System.Text.RegularExpressions;

namespace DashboardEngine.Services;

/// <summary>
/// Resolves ${ENV_VAR} references in strings to their environment variable values.
/// </summary>
public static partial class EnvVarResolver
{
    [GeneratedRegex(@"\$\{([^}]+)\}")]
    private static partial Regex EnvVarPattern();

    public static string Resolve(string input)
    {
        // Process line by line, skipping YAML comments
        var lines = input.Split('\n');
        for (var i = 0; i < lines.Length; i++)
        {
            var trimmed = lines[i].TrimStart();
            if (trimmed.StartsWith('#')) continue;

            lines[i] = EnvVarPattern().Replace(lines[i], match =>
            {
                var varName = match.Groups[1].Value;
                var value = Environment.GetEnvironmentVariable(varName);
                if (value is null)
                    throw new InvalidOperationException(
                        $"Environment variable '{varName}' is not set. " +
                        $"Required by dashboard configuration.");
                return value;
            });
        }
        return string.Join('\n', lines);
    }

    public static string? ResolveOptional(string? input)
    {
        if (input is null) return null;
        return EnvVarPattern().Replace(input, match =>
        {
            var varName = match.Groups[1].Value;
            return Environment.GetEnvironmentVariable(varName) ?? match.Value;
        });
    }
}
