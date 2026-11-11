<?php

namespace App\Http\Controllers\Api\V1\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StatusController extends Controller
{
    public function index(): JsonResponse{
        return response()->json([
            'success' => true,
            'message' => 'KUI Club API is running.',
            'data' => [
                'application' => 'KUI Club Backend',
                'version' => '1.0.0',
                'status' => 'operational',
            ],
        ]);
    }
}
