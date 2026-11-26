# Database exception handling

## Architecture

Database `QueryException` instances are translated centrally in
`App\Exceptions\Database\DatabaseExceptionMapper`. Laravel renders the
translation for API requests in `bootstrap/app.php`.

The client always receives a JSON object containing `message` and
`error_code`. SQL, bindings, connection details, raw PDO messages, exception
class names, and stack traces are not included.

## Mapping

| SQLSTATE / MySQL number | HTTP status | Error code |
| --- | ---: | --- |
| `45000` | 422 | `BUSINESS_RULE_VIOLATION` |
| `23000` / `1062` | 409 | `DUPLICATE_RECORD` |
| `23000` / `1451` | 409 | `FOREIGN_KEY_RESTRICTED` |
| `23000` / `1452` | 422 | `FOREIGN_KEY_INVALID` |
| `23000` / `1048` | 422 | `REQUIRED_FIELD_MISSING` |
| `22001` / `1406` | 422 | `DATA_TOO_LONG` |
| `22003` | 422 | `NUMERIC_OUT_OF_RANGE` |
| `22007` / `22008` | 422 | `INVALID_DATETIME` |
| `40001` / `1213` | 409 | `DATABASE_CONFLICT` |
| `1205` | 503 | `DATABASE_LOCK_TIMEOUT` |
| `08001` / `08004` | 503 | `DATABASE_UNAVAILABLE` |
| `42S02` / `1146` or `42S22` / `1054` | 500 | `DATABASE_SCHEMA_ERROR` |
| Unknown database error | 500 | `DATABASE_ERROR` |

Deadlocks and lock wait failures are not automatically retried. Automatic
retry is unsafe without understanding whether a stored procedure committed
before the failure and whether the endpoint is idempotent.

## Approved business messages

Messages for SQLSTATE `45000` are registered in
`config/database_errors.php` under `approved_business_messages`. The mapper
uses the structured PDO driver message, removes only a leading MySQL error
number, and compares the result against that allowlist.

Unknown `45000` messages receive a generic business-rule response. Never add
an unreviewed driver message to the allowlist.

## Logging

Expected `45000` business-rule failures are not reportable server errors.
Unexpected `QueryException` instances are logged through Laravel's reporting
mechanism with only SQLSTATE, MySQL error number, exception class, and a
correlation/request identifier. Exception objects are not serialized into API
responses.

## Testing

Run the mapper tests with:

```powershell
php artisan test --compact --filter=DatabaseExceptionMapperTest
```

The application database and stored procedures may provide MySQL-specific
integration coverage, but SQLite cannot execute the application's MySQL
stored procedures.
