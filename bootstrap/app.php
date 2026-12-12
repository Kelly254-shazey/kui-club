<?php

use App\Exceptions\Database\DatabaseExceptionMapper;
use App\Http\Middleware\CheckPermission;
use App\Support\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        // web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'permission' => CheckPermission::class,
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

            if (! is_string($correlationId) || trim($correlationId) === '') {
                $correlationId = (string) Str::uuid();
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

        $exceptions->render(function (
            ValidationException $exception,
            Request $request
        ) {
            if (! $request->is('api/*')) {
                return null;
            }

            return ApiResponse::error(
                'The given data was invalid.',
                422,
                $exception->errors()
            );
        });

        $exceptions->render(function (AuthenticationException $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return ApiResponse::error('Unauthenticated.', 401);
        });

        $exceptions->render(function (AuthorizationException $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return ApiResponse::error('Forbidden.', 403);
        });

        $exceptions->render(function (ModelNotFoundException $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return ApiResponse::error('Resource not found.', 404);
        });

        $exceptions->render(function (HttpExceptionInterface $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            $message = match ($exception->getStatusCode()) {
                401 => 'Unauthenticated.',
                403 => 'Forbidden.',
                404 => 'Resource not found.',
                405 => 'Method not allowed.',
                429 => 'Too many requests.',
                503 => 'Service temporarily unavailable.',
                default => 'The request could not be completed.',
            };

            return ApiResponse::error(
                $message,
                $exception->getStatusCode(),
                headers: $exception->getHeaders(),
            );
        });

        $exceptions->render(function (Throwable $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return ApiResponse::error('An unexpected error occurred.', 500);
        });

    })->create();
