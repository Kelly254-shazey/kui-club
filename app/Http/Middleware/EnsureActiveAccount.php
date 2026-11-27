<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveAccount
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || $user->account_status !== 'active' || $user->email_verified_at === null) {
            return response()->json(['message' => 'Your account is not currently available for login.'], 401);
        }

        return $next($request);
    }
}
