<?php

namespace App\Exceptions\Database;

class DatabaseErrorResponse
{
    public function __construct(
        public readonly int $status,
        public readonly string $message,
        public readonly string $errorCode,
    ) {}

    public function toArray(): array
    {
        return [
            'message' => $this->message,
            'error_code' => $this->errorCode,
        ];
    }
}
