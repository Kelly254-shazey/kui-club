<?php

namespace App\Exceptions;

use App\Exceptions\Database\DatabaseExceptionMapper;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\Log;
use Throwable;

class ExceptionDiagnosticLogger
{
    public function __construct(private DatabaseExceptionMapper $databaseExceptionMapper) {}

    public function log(Throwable $exception, Request $request): void
    {
        $isBusinessRuleViolation = $exception instanceof QueryException
            && $this->databaseExceptionMapper->isExpectedBusinessError($exception);

        $context = [
            'exception_class' => $exception::class,
            'exception_message' => $this->safeExceptionMessage($exception),
            'user_id' => $request->user()?->getAuthIdentifier(),
            'method' => $request->method(),
            'endpoint' => $this->endpoint($request),
            'correlation_id' => $request->attributes->get('request_id'),
            'sqlstate' => $exception instanceof QueryException
                ? $this->errorInfoValue($exception, 0)
                : null,
            'database_error_code' => $exception instanceof QueryException
                ? $this->errorInfoValue($exception, 1)
                : null,
            'timestamp' => now()->toIso8601String(),
        ];

        if ($isBusinessRuleViolation) {
            Log::warning('Business rule violation.', $context);

            return;
        }

        Log::error('Unexpected exception.', $context);
    }

    private function safeExceptionMessage(Throwable $exception): string
    {
        $message = $exception instanceof QueryException
            ? ($exception->errorInfo[2] ?? 'Database query failed without a driver message.')
            : $exception->getMessage();

        if (! is_string($message)) {
            $message = $exception->getMessage();
        }

        $message = preg_replace(
            '/(["\']?(?:[\w-]*?(?:password|passwd|passphrase|token|secret|authorization)|[\w-]*api[_-]?key|payment[_\s-]?(?:credential|token|password|secret|key)|card(?:[_\s-]?(?:number|cvv|cvc|security[_\s-]?code))?|cvv|cvc|pin)["\']?\s*[:=]\s*)(?:"[^"]*"|\'[^\']*\'|[^\s,;]+)/iu',
            '$1[REDACTED]',
            $message,
        ) ?? $message;
        $message = preg_replace(
            '/\bBearer\s+[A-Za-z0-9._~+\/=-]+/i',
            'Bearer [REDACTED]',
            $message,
        ) ?? $message;

        if (preg_match('/\A\s*[\[{]/', $message) === 1) {
            return '[Structured exception data redacted]';
        }

        return mb_substr($message, 0, 2000);
    }

    private function endpoint(Request $request): string
    {
        $route = $request->route();

        return $route instanceof Route
            ? '/'.$route->uri()
            : '[unmatched route]';
    }

    private function errorInfoValue(QueryException $exception, int $index): int|string|null
    {
        $value = $exception->errorInfo[$index] ?? null;

        return is_int($value) || is_string($value) ? $value : null;
    }
}
