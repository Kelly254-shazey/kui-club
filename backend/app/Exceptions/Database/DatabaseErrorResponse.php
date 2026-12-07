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
            'success' => false,
            'message' => $this->message,
            'data' => null,
            'errors' => [
                'code' => $this->errorCode,
            ],
        ];
    }
}
