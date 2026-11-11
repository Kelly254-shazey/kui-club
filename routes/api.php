<?php

use App\Http\Controllers\Api\V1\Api\StatusController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\MeController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\Auth\VerifyEmailController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->group(function () {

    Route::get('/status', [StatusController::class, 'index'])
        ->middleware('throttle:5,1')
        ->middleware('auth:sanctum');

    // Public registration endpoint
    Route::prefix('auth')->group(function () {
        Route::post('/register', [RegisterController::class, 'store'])
            ->middleware('throttle:5,1'); // Limit to 5 requests per minute;

        Route::post('/verify-email', [VerifyEmailController::class, 'store'])
            ->middleware('throttle:5,1');

        Route::post('/login', [LoginController::class, 'store'])
            ->middleware('throttle:5,1');

        Route::post('/logout', [LogoutController::class, 'store'])
            ->middleware('auth:sanctum');

        Route::get('/me', [MeController::class, 'show'])
            ->middleware('auth:sanctum');
    });

});
