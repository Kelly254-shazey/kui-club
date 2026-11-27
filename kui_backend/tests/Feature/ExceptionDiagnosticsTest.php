<?php

use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;

it('logs business rule violations and returns the generic API response', function (): void {
    Log::spy();

    $correlationId = 'c0a80123-4567-489a-bcde-123456789abc';
    $driverMessage = '1644 Internal membership rule detail';
    $previous = new PDOException($driverMessage);
    $previous->errorInfo = ['45000', 1644, $driverMessage];
    $exception = new QueryException('mysql', 'CALL sp_example(?)', ['private-value'], $previous);

    Route::middleware('api')->get('/api/diagnostics/business-rule', function (Request $request) use ($exception) {
        $request->setUserResolver(fn () => new class
        {
            public function getAuthIdentifier(): int
            {
                return 73;
            }
        });

        throw $exception;
    });

    $response = $this->getJson('/api/diagnostics/business-rule', [
        'X-Request-ID' => $correlationId,
    ]);

    $response->assertUnprocessable()
        ->assertExactJson([
            'message' => 'The request could not be completed because a business rule was not satisfied.',
            'error_code' => 'BUSINESS_RULE_VIOLATION',
        ])
        ->assertHeader('X-Request-ID', $correlationId);

    Log::shouldHaveReceived('warning')->once()->withArgs(
        function (string $message, array $context) use ($correlationId, $driverMessage): bool {
            expect($message)->toBe('Business rule violation.')
                ->and($context)->toMatchArray([
                    'exception_class' => QueryException::class,
                    'exception_message' => $driverMessage,
                    'user_id' => 73,
                    'method' => 'GET',
                    'endpoint' => '/api/diagnostics/business-rule',
                    'correlation_id' => $correlationId,
                    'sqlstate' => '45000',
                    'database_error_code' => 1644,
                ])
                ->and($context['timestamp'])->toBeString();

            return true;
        },
    );
});

it('logs unexpected exceptions and returns no internal details to API consumers', function (): void {
    Log::spy();
    config(['app.debug' => false]);

    Route::middleware('api')->get('/api/diagnostics/unexpected', function () {
        throw new RuntimeException('Unexpected failure with password=topsecret and token=private');
    });

    $response = $this->getJson('/api/diagnostics/unexpected');
    $responseBody = $response->getContent();
    $correlationId = $response->headers->get('X-Request-ID');

    $response->assertInternalServerError();

    expect($responseBody)
        ->not->toContain('topsecret')
        ->not->toContain('private')
        ->and($correlationId)->toMatch('/\A[0-9a-f-]{36}\z/i');

    Log::shouldHaveReceived('error')->once()->withArgs(
        function (string $message, array $context) use ($correlationId): bool {
            expect($message)->toBe('Unexpected exception.')
                ->and($context)->toMatchArray([
                    'exception_class' => RuntimeException::class,
                    'exception_message' => 'Unexpected failure with password=[REDACTED] and token=[REDACTED]',
                    'user_id' => null,
                    'method' => 'GET',
                    'endpoint' => '/api/diagnostics/unexpected',
                    'correlation_id' => $correlationId,
                    'sqlstate' => null,
                    'database_error_code' => null,
                ])
                ->and($context['timestamp'])->toBeString();

            return true;
        },
    );
});
