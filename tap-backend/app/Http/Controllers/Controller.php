<?php

namespace App\Http\Controllers;

use OpenApi\Attributes as OA;

#[OA\Info(
    title: 'TAP Terminal API',
    version: '1.0.0',
    description: 'API para el sistema de gestión de TAP Terminal - Manzanillo, Colima.'
)]
#[OA\SecurityScheme(
    securityScheme: 'bearerAuth',
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT'
)]
#[OA\Server(url: 'http://localhost:8000', description: 'Servidor local')]
abstract class Controller
{
}
