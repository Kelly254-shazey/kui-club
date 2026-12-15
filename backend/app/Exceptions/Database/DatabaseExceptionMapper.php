<?php

namespace App\Exceptions\Database;

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Log;

class DatabaseExceptionMapper
{
    private const GENERIC_BUSINESS_MESSAGE =
        'The request could not be completed because a business rule was not satisfied.';

    public function map(QueryException $exception): DatabaseErrorResponse
    {
        $sqlState = $this->normalizeScalar($exception->errorInfo[0] ?? null);
        $errorNumber = $this->normalizeNumber($exception->errorInfo[1] ?? null);

        if ($sqlState === '45000') {
            $message = $this->approvedBusinessMessage($exception);

            return new DatabaseErrorResponse(
                422,
                $message,
                'BUSINESS_RULE_VIOLATION',
            );
        }

        if ($sqlState === '23000') {
            return match ($errorNumber) {
                1062 => new DatabaseErrorResponse(409, 'A record with the submitted value already exists.', 'DUPLICATE_RECORD'),
                1451 => new DatabaseErrorResponse(409, 'The record is in use and cannot be deleted.', 'FOREIGN_KEY_RESTRICTED'),
                1452 => new DatabaseErrorResponse(422, 'The submitted record references a record that does not exist.', 'FOREIGN_KEY_INVALID'),
                1048 => new DatabaseErrorResponse(422, 'A required value is missing.', 'REQUIRED_FIELD_MISSING'),
                default => new DatabaseErrorResponse(422, 'The submitted data violates a database constraint.', 'INTEGRITY_CONSTRAINT_VIOLATION'),
            };
        }

        if ($sqlState === '22001' || $errorNumber === 1406) {
            return new DatabaseErrorResponse(422, 'A submitted value is too long.', 'DATA_TOO_LONG');
        }

        if ($sqlState === '22003') {
            return new DatabaseErrorResponse(422, 'A submitted numeric value is out of range.', 'NUMERIC_OUT_OF_RANGE');
        }

        if ($sqlState === '22007' || $sqlState === '22008') {
            return new DatabaseErrorResponse(422, 'A submitted date or time value is invalid.', 'INVALID_DATETIME');
        }

        if ($sqlState === '40001' || $errorNumber === 1213) {
            return new DatabaseErrorResponse(409, 'The operation conflicted with another database operation. Please try again.', 'DATABASE_CONFLICT');
        }

        if ($errorNumber === 1205) {
            return new DatabaseErrorResponse(503, 'The database is temporarily busy. Please try again.', 'DATABASE_LOCK_TIMEOUT');
        }

        if ($sqlState === '08001' || $sqlState === '08004') {
            return new DatabaseErrorResponse(503, 'The database is temporarily unavailable.', 'DATABASE_UNAVAILABLE');
        }

        if ($errorNumber === 1045) {
            return new DatabaseErrorResponse(
                503,
                'The database connection is not configured correctly. Please contact support.',
                'DATABASE_CONFIGURATION_ERROR',
            );
        }

        if (
            $sqlState === '42S02'
            || $sqlState === '42S22'
            || $errorNumber === 1146
            || $errorNumber === 1054
        ) {
            return new DatabaseErrorResponse(500, 'The requested operation could not be completed.', 'DATABASE_SCHEMA_ERROR');
        }
        Log::error('Database operation failed.', [
            'message' => $exception->getMessage(),
            'file' => $exception->getFile(),
            'line' => $exception->getLine(),
        ]);
        return new DatabaseErrorResponse(500, 'The requested operation could not be completed.', 'DATABASE_ERROR');
    }

    public function isExpectedBusinessError(QueryException $exception): bool
    {
        return $this->normalizeScalar($exception->errorInfo[0] ?? null) === '45000';
    }

    private function approvedBusinessMessage(QueryException $exception): string
    {
        $driverMessage = $this->normalizeScalar($exception->errorInfo[2] ?? null);

        if ($driverMessage === null) {
            return self::GENERIC_BUSINESS_MESSAGE;
        }

        $driverMessage = preg_replace('/^\d{3,5}\s*/', '', $driverMessage) ?? $driverMessage;
        $approvedMessages = config('database_errors.approved_business_messages', []);

        return is_array($approvedMessages)
            && in_array($driverMessage, $approvedMessages, true)
                ? $driverMessage
                : self::GENERIC_BUSINESS_MESSAGE;
    }

    private function normalizeScalar(mixed $value): ?string
    {
        if (! is_string($value) && ! is_int($value)) {
            return null;
        }

        $normalized = trim((string) $value);

        return $normalized === '' ? null : $normalized;
    }

    private function normalizeNumber(mixed $value): ?int
    {
        if (! is_string($value) && ! is_int($value)) {
            return null;
        }

        if (! ctype_digit(trim((string) $value))) {
            return null;
        }

        return (int) $value;
    }
}
