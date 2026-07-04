<?php

use App\Providers\AppServiceProvider;

return [
    AppServiceProvider::class,
    MongoDB\Laravel\MongoDBServiceProvider::class,
    Tymon\JWTAuth\Providers\LaravelServiceProvider::class,
    L5Swagger\L5SwaggerServiceProvider::class,
    Barryvdh\DomPDF\ServiceProvider::class,
];
