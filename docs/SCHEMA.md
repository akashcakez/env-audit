# Schema Reference (`env.schema.json`)

`env-audit` uses a human-readable JSON file mapping variable names to validation rules.

## Supported Types

| Type | Validation Rule | Example |
| :--- | :--- | :--- |
| `string` | Any non-empty string (if required) | `"hello"` |
| `number` | Finite integer or floating-point value | `"42"`, `"3.14"` |
| `port` | Integer between `1` and `65535` | `"3000"`, `"8080"` |
| `boolean` | `true`, `false`, `1`, `0`, `yes`, `no` (case-insensitive) | `"true"` |
| `url` | RFC-compliant URL including protocol | `"https://api.example.com"` |
| `email` | Standard email address format | `"ops@example.com"` |
| `json` | Valid JSON string payload | `'{"region":"ap-south-1"}'` |
| `cidr` | Valid IPv4 CIDR notation | `"10.0.0.0/16"` |
| `enum` | Must match one entry in `"values": [...]` | `"production"` |

## Rule Properties

- `type` *(required)*: One of the types listed above.
- `required` *(boolean, default `true`)*: Whether missing/empty values fail validation.
- `secret` *(boolean)*: Forces value redaction in all error outputs. Keys matching `SECRET`, `TOKEN`, `PASSWORD`, `API_KEY`, or `DATABASE_URL` are classified as sensitive unless `secret: false` is explicitly set. All raw environment values are omitted from diagnostics regardless of classification.
- `default` *(string)*: Fallback value used if the key is omitted.
- `pattern` *(string)*: Optional regular expression string tested against the value.
- `values` *(string[])*: Allowed values when `type` is `"enum"`.
- `description` *(string)*: Used by `env-audit docs` to generate Markdown documentation.
