<?php

use App\Exceptions\Database\DatabaseExceptionMapper;
use App\Exceptions\ExceptionDiagnosticLogger;
use App\Http\Middleware\AssignRequestId;
use App\Http\Middleware\CheckPermission;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        // web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(append: [
            AssignRequestId::class,
        ]);

        $middleware->alias([
            'permission' => CheckPermission::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->dontReportDuplicates();

        $exceptions->report(function (Throwable $exception): bool {
            app(ExceptionDiagnosticLogger::class)->log($exception, request());

            return false;
        });

        $exceptions->render(function (QueryException $exception, Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            $response = app(DatabaseExceptionMapper::class)->map($exception);

            return response()->json($response->toArray(), $response->status);
        });
    })->create();
