<?php

use App\Exceptions\Database\DatabaseExceptionMapper;
use Illuminate\Database\QueryException;
use PDOException;

function mysqlQueryException(string $sqlState, int $errorNumber, string $driverMessage): QueryException
{
    $previous = new PDOException($driverMessage);
    $previous->errorInfo = [$sqlState, $errorNumber, $driverMessage];

    return new QueryException(
        'mysql',
        'CALL sp_example(?, ?)',
        ['secret-binding', 'second-secret-binding'],
        $previous,
        [
            'driver' => 'mysql',
            'host' => '127.0.0.1',
            'port' => 3306,
            'database' => 'kui_club',
        ],
    );
}

it('returns an approved 422 business message without database details', function (): void {
    $exception = mysqlQueryException(
        '45000',
        1644,
        '1644 You are already an active member of this group.',
    );

    $response = app(DatabaseExceptionMapper::class)->map($exception);

    expect($response->status)->toBe(422)
        ->and($response->errorCode)->toBe('BUSINESS_RULE_VIOLATION')
        ->and($response->message)->toBe('You are already an active member of this group.')
        ->and($response->toArray())->not->toContain('CALL sp_example')
        ->and($response->toArray())->not->toContain('secret-binding')
        ->and($response->toArray())->not->toContain('127.0.0.1');
});

it('returns a generic 422 business message for unknown stored procedure messages', function (): void {
    $exception = mysqlQueryException('45000', 1644, '1644 Internal implementation detail');

    $response = app(DatabaseExceptionMapper::class)->map($exception);

    expect($response->status)->toBe(422)
        ->and($response->message)->toBe(
            'The request could not be completed because a business rule was not satisfied.',
        );
});

it('returns 409 for duplicate entries', function (): void {
    $response = app(DatabaseExceptionMapper::class)
        ->map(mysqlQueryException('23000', 1062, 'Duplicate entry'));

    expect($response->status)->toBe(409)
        ->and($response->errorCode)->toBe('DUPLICATE_RECORD')
        ->and($response->toArray())->toBe([
            'success' => false,
            'message' => 'A record with the submitted value already exists.',
            'data' => null,
            'errors' => ['code' => 'DUPLICATE_RECORD'],
        ]);
});

it('returns 409 for foreign key restrictions', function (): void {
    $response = app(DatabaseExceptionMapper::class)
        ->map(mysqlQueryException('23000', 1451, 'Cannot delete or update a parent row'));

    expect($response->status)->toBe(409)
        ->and($response->errorCode)->toBe('FOREIGN_KEY_RESTRICTED');
});

it('returns 422 for missing parent records', function (): void {
    $response = app(DatabaseExceptionMapper::class)
        ->map(mysqlQueryException('23000', 1452, 'Cannot add or update a child row'));

    expect($response->status)->toBe(422)
        ->and($response->errorCode)->toBe('FOREIGN_KEY_INVALID');
});

it('returns 422 for data and numeric range errors', function (string $sqlState, int $errorNumber, string $errorCode): void {
    $response = app(DatabaseExceptionMapper::class)
        ->map(mysqlQueryException($sqlState, $errorNumber, 'Database data error'));

    expect($response->status)->toBe(422)
        ->and($response->errorCode)->toBe($errorCode);
})->with([
    'data too long' => ['22001', 1406, 'DATA_TOO_LONG'],
    'numeric range' => ['22003', 1264, 'NUMERIC_OUT_OF_RANGE'],
    'invalid date' => ['22007', 1292, 'INVALID_DATETIME'],
]);

it('returns 503 for database lock and connectivity failures', function (string $sqlState, int $errorNumber, string $errorCode): void {
    $response = app(DatabaseExceptionMapper::class)
        ->map(mysqlQueryException($sqlState, $errorNumber, 'Internal database failure'));

    expect($response->status)->toBe(503)
        ->and($response->errorCode)->toBe($errorCode);
})->with([
    'lock timeout' => ['HY000', 1205, 'DATABASE_LOCK_TIMEOUT'],
    'connection failure' => ['08001', 2002, 'DATABASE_UNAVAILABLE'],
]);

it('returns a sanitized 500 for unknown database errors', function (): void {
    $exception = mysqlQueryException(
        'HY000',
        9999,
        'SQLSTATE[HY000]: Database: kui_club SQL: SELECT secret',
    );

    $response = app(DatabaseExceptionMapper::class)->map($exception);

    expect($response->status)->toBe(500)
        ->and($response->errorCode)->toBe('DATABASE_ERROR')
        ->and($response->message)->toBe('The requested operation could not be completed.')
        ->and(json_encode($response->toArray(), JSON_THROW_ON_ERROR))->not->toContain('SQLSTATE')
        ->and(json_encode($response->toArray(), JSON_THROW_ON_ERROR))->not->toContain('kui_club')
        ->and(json_encode($response->toArray(), JSON_THROW_ON_ERROR))->not->toContain('secret');
});
