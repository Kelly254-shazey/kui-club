<?php

use App\Http\Controllers\Api\V1\Api\StatusController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\Auth\VerifyEmailController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\PreferenceController;
use App\Http\Controllers\Api\V1\Auth\ChangePasswordController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->group(function () {

    Route::get('/status', [StatusController::class, 'index']);
        

    // Public registration endpoint
    Route::prefix('auth')->group(function (){
         Route::post('/register', [RegisterController::class, 'store'])
            ->middleware('throttle:5,1'); // Limit to 5 requests per minute;
    
        Route::post('/verify-email', [VerifyEmailController::class, 'store'])
            ->middleware('throttle:5,1');

        Route::post('/login', [LoginController::class, 'store'])
            ->middleware('throttle:5,1');

        Route::post('/logout', [LogoutController::class, 'store'])
            ->middleware('auth:sanctum');
        Route::patch('/password', [ChangePasswordController::class, 'update'])
            ->middleware('auth:sanctum');
    });

    
    Route::prefix('users')->group(function (){
        Route::get('/', [ProfileController::class, 'index'])
            ->middleware('auth:sanctum');
        Route::patch('/profile', [ProfileController::class, 'update'])
            ->middleware('auth:sanctum');
        Route::get('/profile', [ProfileController::class, 'show'])
            ->middleware('auth:sanctum');
        Route::get('/preferences', [PreferenceController::class, 'show'])
        ->middleware('auth:sanctum');
        Route::patch('/preferences', [PreferenceController::class, 'update'])
        ->middleware('auth:sanctum');
    });
    
    
});
