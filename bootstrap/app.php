<?php

use App\Exceptions\Database\DatabaseExceptionMapper;
use App\Http\Middleware\CheckPermission;
use App\Http\Middleware\EnsureActiveAccount;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withBroadcasting(__DIR__.'/../routes/channels.php', ['prefix' => 'api/v1', 'middleware' => ['api', 'auth:sanctum', 'account.active']])
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'permission' => CheckPermission::class,
            'account.active' => EnsureActiveAccount::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->dontReportDuplicates();

        $exceptions->report(function (QueryException $exception): bool {
            if (app(DatabaseExceptionMapper::class)->isExpectedBusinessError($exception)) {
                return false;
            }

            $sqlState = is_string($exception->errorInfo[0] ?? null)
                ? $exception->errorInfo[0]
                : null;
            $errorNumber = is_int($exception->errorInfo[1] ?? null)
                ? $exception->errorInfo[1]
                : null;

            $correlationId = request()->header('X-Request-ID');

            if (!is_string($correlationId) || trim($correlationId) === '') {
                $correlationId = (string) \Illuminate\Support\Str::uuid();
            }

            Log::withContext([
                'correlation_id' => $correlationId,
            ]);

            Log::error('Unexpected database exception.', [
                'sqlstate' => $sqlState,
                'mysql_error_number' => $errorNumber,
                'exception_class' => get_class($exception),
            ]);

            return true;
        });

        $exceptions->render(function (QueryException $exception, Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            $response = app(DatabaseExceptionMapper::class)->map($exception);

            return response()->json($response->toArray(), $response->status);
        });
    })->create();
