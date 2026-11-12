<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Permission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;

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

    public function assignRole(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,user_id'],
            'role_key' => ['required', 'string', 'exists:roles,role_key'],
            'expires_at' => ['nullable', 'date', 'after:now'],
        ]);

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

    public function revokeRole(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_role_id' => [
                'required',
                'integer',
                'exists:user_roles,user_role_id',
            ],
            'reason' => [
                'required',
                'string',
                'max:500',
            ],
        ]);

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
}



