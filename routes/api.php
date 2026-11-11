<?php

use App\Http\Controllers\Api\V1\Api\StatusController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->group(function () {

    Route::get('/status', [StatusController::class, 'index']);

    // Public registration endpoint
    Route::post('/register', [RegisterController::class, 'store'])
        ->middleware('throttle:5,1'); // Limit to 5 requests per minute;
});
