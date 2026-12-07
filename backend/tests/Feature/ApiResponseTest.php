<?php

use App\Models\User;
use App\Services\Auth\LoginService;
use App\Services\Events\EventService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;

it('returns the standard success envelope for the status endpoint', function (): void {
    $response = $this->getJson('/api/status');

    $response->assertOk()
        ->assertJsonStructure([
            'success',
            'message',
            'data',
        ])
        ->assertJsonPath('success', true);
});

it('preserves API Resource data without adding a nested data envelope', function (): void {
    $resource = new class(['id' => 17]) extends JsonResource
    {
        public function toArray(Request $request): array
        {
            return ['id' => $this->resource['id']];
        }
    };

    $response = ApiResponse::resource($resource, 'Resource loaded.');

    expect($response->getData(true))->toBe([
        'data' => ['id' => 17],
        'success' => true,
        'message' => 'Resource loaded.',
    ]);
});

it('returns paginator items and metadata inside the standard envelope', function (): void {
    $paginator = new LengthAwarePaginator(
        [['id' => 17]],
        21,
        10,
        2,
        ['path' => '/api/v1/events'],
    );

    $response = ApiResponse::paginatedPaginator($paginator, 'Events retrieved successfully.');

    $payload = $response->getData(true);

    expect($payload['success'])->toBeTrue()
        ->and($payload['message'])->toBe('Events retrieved successfully.')
        ->and($payload['data'])->toBe([['id' => 17]])
        ->and($payload['meta']['pagination']['current_page'])->toBe(2)
        ->and($payload['meta']['pagination']['total'])->toBe(21)
        ->and($payload['meta']['pagination']['per_page'])->toBe(10);
});

it('returns event listings in the standard paginated envelope', function (): void {
    $paginator = new LengthAwarePaginator(
        [['event_id' => 17]],
        1,
        10,
        1,
        ['path' => '/api/v1/events'],
    );

    $this->mock(EventService::class, function ($mock) use ($paginator): void {
        $mock->shouldReceive('getUpcomingPublicEvents')
            ->once()
            ->andReturn($paginator);
    });

    $this->getJson('/api/v1/events')
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.0.event_id', 17)
        ->assertJsonPath('meta.pagination.total', 1);
});

it('returns field-specific validation errors in the standard envelope', function (): void {
    $response = $this->postJson('/api/v1/auth/login', []);

    $response->assertUnprocessable()
        ->assertJsonStructure([
            'success',
            'message',
            'data',
            'errors' => ['identifier', 'password'],
        ])
        ->assertJsonPath('success', false)
        ->assertJsonPath('data', null);
});

it('preserves login data inside the standard success envelope', function (): void {
    $this->mock(LoginService::class, function ($mock): void {
        $mock->shouldReceive('login')
            ->once()
            ->andReturn([
                'status' => 200,
                'body' => [
                    'message' => 'Login successful.',
                    'data' => [
                        'access_token' => 'test-token',
                        'token_type' => 'Bearer',
                    ],
                ],
            ]);
    });

    $response = $this->postJson('/api/v1/auth/login', [
        'identifier' => 'student@example.test',
        'password' => 'valid-password',
    ]);

    $response->assertOk()
        ->assertExactJson([
            'success' => true,
            'message' => 'Login successful.',
            'data' => [
                'access_token' => 'test-token',
                'token_type' => 'Bearer',
            ],
        ]);
});

it('preserves login failure status in the standard error envelope', function (): void {
    $this->mock(LoginService::class, function ($mock): void {
        $mock->shouldReceive('login')
            ->once()
            ->andReturn([
                'status' => 401,
                'body' => [
                    'message' => 'Invalid registration number or password.',
                ],
            ]);
    });

    $response = $this->postJson('/api/v1/auth/login', [
        'identifier' => 'student@example.test',
        'password' => 'incorrect-password',
    ]);

    $response->assertUnauthorized()
        ->assertExactJson([
            'success' => false,
            'message' => 'Invalid registration number or password.',
            'data' => null,
            'errors' => null,
        ]);
});

it('returns a standard 401 response for unauthenticated API requests', function (): void {
    $response = $this->getJson('/api/v1/users/profile');

    $response->assertUnauthorized()
        ->assertExactJson([
            'success' => false,
            'message' => 'Unauthenticated.',
            'data' => null,
            'errors' => null,
        ]);
});

it('returns a standard 403 response when an authenticated user lacks permission', function (): void {
    Gate::define('permission', fn (User $user, string $permission): bool => false);
    $this->actingAs(new User(['user_id' => 1]), 'sanctum');

    $response = $this->getJson('/api/v1/users');

    $response->assertForbidden()
        ->assertExactJson([
            'success' => false,
            'message' => 'Forbidden.',
            'data' => null,
            'errors' => null,
        ]);
});

it('returns a standard 404 response for missing API routes', function (): void {
    $response = $this->getJson('/api/v1/does-not-exist');

    $response->assertNotFound()
        ->assertExactJson([
            'success' => false,
            'message' => 'Resource not found.',
            'data' => null,
            'errors' => null,
        ]);
});

it('does not expose unexpected API exception details', function (): void {
    Route::get('/api/v1/test-failure', function () {
        throw new RuntimeException('database password and SQL must not be exposed');
    });

    $response = $this->getJson('/api/v1/test-failure');

    $response->assertServerError()
        ->assertExactJson([
            'success' => false,
            'message' => 'An unexpected error occurred.',
            'data' => null,
            'errors' => null,
        ])
        ->assertDontSee('database password')
        ->assertDontSee('SQL');
});
