<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class CheckPermission
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        // Check if the user has the required permission using the defined gate
        if (! Gate::allows('permission', $permission)) {
            abort(403, 'You do not have permission to perform this action.');
        }

        // pass the request to the next middleware or controller
        return $next($request);
    }
}
