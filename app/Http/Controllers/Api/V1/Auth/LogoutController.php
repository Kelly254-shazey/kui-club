<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class LogoutController extends Controller
{
    public function store(Request $request)
    {
        // Revoke only the token used for this request
        $request->user()->currentAccessToken()->delete();

        return ApiResponse::success(null, 'Successfully logged out.');
    }
}
