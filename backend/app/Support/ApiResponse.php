<?php

namespace App\Support;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\JsonResource;

class ApiResponse
{
    /**
     * Return a successful API response.
     */
    public static function success(
        mixed $data = null,
        string $message = 'Request completed successfully.',
        int $status = 200
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
        ], $status);
    }

    /**
     * Add the standard envelope around a resource's existing top-level output.
     */
    public static function resource(
        JsonResource $resource,
        string $message,
        ?int $status = null,
    ): JsonResponse {
        $response = $resource->response(request());
        $payload = $response->getData(true);
        $payload['success'] = true;
        $payload['message'] = $message;

        return response()->json(
            $payload,
            $status ?? $response->getStatusCode(),
            $response->headers->all(),
        );
    }

    /**
     * Return a failed API response.
     */
    public static function error(
        string $message,
        int $status = 400,
        mixed $errors = null,
        array $headers = [],
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'message' => $message,
            'data' => null,
            'errors' => $errors,
        ], $status, $headers);
    }

    /**
     * Return a successful paginated API response.
     */
    public static function paginated(
        mixed $data,
        array $pagination,
        string $message = 'Records retrieved successfully.'
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
            'meta' => [
                'pagination' => $pagination,
            ],
        ]);
    }

    /**
     * Return a standard envelope for a length-aware paginator.
     */
    public static function paginatedPaginator(
        LengthAwarePaginator $paginator,
        string $message = 'Records retrieved successfully.',
    ): JsonResponse {
        return self::paginated(
            $paginator->items(),
            [
                'current_page' => $paginator->currentPage(),
                'first_page_url' => $paginator->url(1),
                'from' => $paginator->firstItem(),
                'last_page' => $paginator->lastPage(),
                'last_page_url' => $paginator->url($paginator->lastPage()),
                'next_page_url' => $paginator->nextPageUrl(),
                'path' => $paginator->path(),
                'per_page' => $paginator->perPage(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'to' => $paginator->lastItem(),
                'total' => $paginator->total(),
            ],
            $message,
        );
    }
}
