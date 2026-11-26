<?php

namespace App\Http\Controllers\Api\V1\Rbac;

use App\Http\Controllers\Controller;
use App\Http\Requests\Rbac\AssignRoleRequest;
use App\Http\Requests\Rbac\RevokeRoleRequest;
use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Http\Requests\Rbac\CreateOverrideRequest;


class RbacController extends Controller
{
    public function roles(): JsonResponse
    {
        $roles = Role::query()
            ->orderBy('role_id')
            ->get([
                'role_id',
                'role_key',
                'role_name',
                'description',
                'is_system_role',
            ]);

        return response()->json([
            'message' => 'Roles retrieved successfully.',
            'data' => $roles,
        ]);
    }

    public function permissions(): JsonResponse
    {
        $permissions = Permission::query()
            ->orderBy('permission_id')
            ->get([
                'permission_id',
                'permission_key',
                'description',
            ]);

        return response()->json([
            'message' => 'Permissions retrieved successfully.',
            'data' => $permissions,
        ]);
    }

    public function myAccess(Request $request): JsonResponse
    {
        $user = $request->user();

        // Retrieve active role assignments.
        $roles = $user->userRoles()
            ->with('role:role_id,role_key,role_name,description')
            ->whereNull('revoked_at')
            ->where(function ($query) {
                $query->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->get()
            ->pluck('role');

        // Retrieve effective permissions from the database view.
        $permissions = DB::table('v_user_effective_permissions')
            ->where('user_id', $user->user_id)
            ->orderBy('permission_key')
            ->get([
                'permission_id',
                'permission_key',
            ]);

        return response()->json([
            'message' => 'User access retrieved successfully.',
            'data' => [
                'roles' => $roles,
                'permissions' => $permissions,
            ],
        ]);
    }

    public function assignRole(AssignRoleRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $assignedBy = $request->user()->user_id;

        try {
            DB::statement(
                'CALL sp_assign_user_role(?, ?, ?, ?)',
                [
                    $validated['user_id'],
                    $validated['role_key'],
                    $assignedBy,
                    $validated['expires_at'] ?? null,
                ]
            );

            return response()->json([
                'message' => 'Role assigned successfully.',
            ], 201);

        } catch (QueryException $exception) {
            return response()->json([
                'message' => 'Role assignment failed. Check your permissions and the assignment rules.',
            ], 422);
        }
    }

    public function revokeRole(RevokeRoleRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $revokedBy = $request->user()->user_id;

        try {
            DB::statement(
                'CALL sp_revoke_user_role(?, ?, ?)',
                [
                    $validated['user_role_id'],
                    $revokedBy,
                    $validated['reason'],
                ]
            );

            return response()->json([
                'message' => 'Role revoked successfully.',
            ]);

        } catch (QueryException $exception) {
            return response()->json([
                'message' => 'Role revocation failed. Check your permissions and the revocation rules.',
            ], 422);
        }
    }

    public function createOverride(CreateOverrideRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $actor = $request->user();

        // Only privileged administrators can manage overrides.
        if (! $actor->hasPermission('rbac.assign_privileged')) {
            abort(403, 'You are not authorized to manage permission overrides.');
        }

        $connection = DB::connection();

        $permissionId = DB::table('permissions')
            ->where('permission_key', $validated['permission_key'])
            ->value('permission_id');

        // Set audit information for the database triggers.
        $ip = $request->ip();

        $connection->statement(
            'SET @kui_actor_user_id = ?, @kui_request_id = ?, @kui_client_ip = ?',
            [
                $actor->user_id,
                (string) Str::uuid(),
                $ip ? inet_pton($ip) : null,
            ]
        );

        try {
            $overrideId = $connection->transaction(function () use (
                $validated,
                $actor,
                $permissionId
            ) {
                return DB::table('user_permission_overrides')
                    ->insertGetId([
                        'user_id' => $validated['user_id'],
                        'permission_id' => $permissionId,
                        'effect' => $validated['effect'],
                        'reason' => $validated['reason'],
                        'granted_by' => $actor->user_id,
                        'expires_at' => $validated['expires_at'] ?? null,
                    ]);
            });

            return response()->json([
                'message' => 'Permission override created successfully.',
                'data' => [
                    'override_id' => $overrideId,
                ],
            ], 201);

        } finally {
            // Prevent audit information leaking into later requests.
            $connection->statement(
                'SET @kui_actor_user_id = NULL,
                    @kui_request_id = NULL,
                    @kui_client_ip = NULL'
            );
        }
    }

    public function userOverrides(Request $request, int $userId): JsonResponse
    {
        // Only privileged administrators can view permission overrides.
        if (!$request->user()->hasPermission('rbac.assign_privileged')) {
            abort(403, 'You are not authorized to view permission overrides.');
        }

        $overrides = DB::table('user_permission_overrides as upo')
            ->join('permissions as p', 'p.permission_id', '=', 'upo.permission_id')
            ->join('users as u', 'u.user_id', '=', 'upo.user_id')
            ->leftJoin('users as admin', 'admin.user_id', '=', 'upo.granted_by')
            ->where('upo.user_id', $userId)
            ->select([
                'upo.override_id',
                'upo.user_id',
                'u.email as user_email',
                'p.permission_key',
                'p.description as permission_description',
                'upo.effect',
                'upo.reason',
                'upo.granted_by',
                'admin.email as granted_by_email',
                'upo.created_at',
                'upo.expires_at',
                'upo.revoked_at',
            ])
            ->orderByDesc('upo.created_at')
            ->get();

        return response()->json([
            'message' => 'Permission overrides retrieved successfully.',
            'data' => $overrides,
        ]);
    }

    public function revokeOverride(Request $request, int $overrideId): JsonResponse
    {
        $actor = $request->user();

        if (!$actor->hasPermission('rbac.assign_privileged')) {
            abort(403, 'You are not authorized to revoke permission overrides.');
        }

        $connection = DB::connection();
        $ip = $request->ip();

        // Set audit information used by the database trigger.
        $connection->statement(
            'SET @kui_actor_user_id = ?, @kui_request_id = ?, @kui_client_ip = ?',
            [
                $actor->user_id,
                (string) Str::uuid(),
                $ip ? inet_pton($ip) : null,
            ]
        );

        try {
            $result = $connection->transaction(function () use ($connection, $overrideId) {
                // Lock the record while checking and updating it.
                $override = $connection->table('user_permission_overrides')
                    ->where('override_id', $overrideId)
                    ->lockForUpdate()
                    ->first();

                if (!$override) {
                    return 'not_found';
                }

                if ($override->revoked_at !== null) {
                    return 'already_revoked';
                }

                $connection->table('user_permission_overrides')
                    ->where('override_id', $overrideId)
                    ->update([
                        'revoked_at' => DB::raw('UTC_TIMESTAMP(6)'),
                    ]);

                return 'revoked';
            });
        } finally {
            // Prevent audit information from leaking into the next request.
            $connection->statement(
                'SET @kui_actor_user_id = NULL, @kui_request_id = NULL, @kui_client_ip = NULL'
            );
        }

        if ($result === 'not_found') {
            return response()->json([
                'message' => 'Permission override not found.',
            ], 404);
        }

        if ($result === 'already_revoked') {
            return response()->json([
                'message' => 'This permission override has already been revoked.',
            ], 409);
        }

        return response()->json([
            'message' => 'Permission override revoked successfully.',
        ]);
    }
}
