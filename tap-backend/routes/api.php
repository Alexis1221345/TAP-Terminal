<?php

declare(strict_types=1);

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\ProfileController;
use Illuminate\Support\Facades\Route;

// Rutas públicas con rate limiting para prevenir fuerza bruta
Route::prefix('auth')->middleware('throttle:10,1')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
});

Route::middleware('auth:api')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);

    // Productos — solo usuarios con sección 'products' en su perfil
    Route::middleware('section:products')->group(function () {
        Route::get('/products/export/pdf', [ProductController::class, 'exportPdf']);
        Route::get('/products/export/excel', [ProductController::class, 'exportExcel']);
        Route::apiResource('/products', ProductController::class);
    });

    // Usuarios — solo usuarios con sección 'users' en su perfil
    Route::middleware('section:users')->group(function () {
        Route::get('/users/export/pdf', [UserController::class, 'exportPdf']);
        Route::get('/users/export/excel', [UserController::class, 'exportExcel']);
        Route::post('/users/upload-photo', [UserController::class, 'uploadPhoto']);
        Route::apiResource('/users', UserController::class);
    });

    // Perfiles — solo usuarios con sección 'profiles' en su perfil
    Route::middleware('section:profiles')->group(function () {
        Route::get('/profiles/export/pdf', [ProfileController::class, 'exportPdf']);
        Route::get('/profiles/export/excel', [ProfileController::class, 'exportExcel']);
        Route::apiResource('/profiles', ProfileController::class);
    });
});
