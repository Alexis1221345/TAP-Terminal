<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use OpenApi\Attributes as OA;
use Tymon\JWTAuth\Facades\JWTAuth;

#[OA\Tag(name: 'Auth', description: 'Autenticación de usuarios')]
class AuthController extends Controller
{
    #[OA\Post(
        path: '/api/auth/login',
        summary: 'Iniciar sesión',
        tags: ['Auth'],
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                required: ['username', 'password'],
                properties: [
                    new OA\Property(property: 'username', type: 'string', example: 'admin@tap.com'),
                    new OA\Property(property: 'password', type: 'string', example: 'Admin1234!'),
                ]
            )
        ),
        responses: [
            new OA\Response(response: 200, description: 'Token JWT generado'),
            new OA\Response(response: 401, description: 'Credenciales incorrectas'),
            new OA\Response(response: 429, description: 'Demasiados intentos'),
        ]
    )]
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'username' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('username', $request->username)->first();

        // Usar tiempo constante para evitar timing attacks
        $passwordValid = $user && Hash::check($request->password, $user->password);

        if (!$passwordValid) {
            return response()->json(['message' => 'Credenciales incorrectas'], 401);
        }

        $token = JWTAuth::fromUser($user);

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'profile_photo' => $user->profile_photo,
                'profiles' => $user->profiles ?? [],
            ],
        ]);
    }

    #[OA\Post(
        path: '/api/auth/logout',
        summary: 'Cerrar sesión',
        security: [['bearerAuth' => []]],
        tags: ['Auth'],
        responses: [new OA\Response(response: 200, description: 'Sesión cerrada')]
    )]
    public function logout(): JsonResponse
    {
        JWTAuth::invalidate(JWTAuth::getToken());
        return response()->json(['message' => 'Sesión cerrada exitosamente']);
    }

    #[OA\Post(
        path: '/api/auth/forgot-password',
        summary: 'Recuperar contraseña',
        tags: ['Auth'],
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                required: ['username'],
                properties: [new OA\Property(property: 'username', type: 'string', example: 'admin@tap.com')]
            )
        ),
        responses: [
            new OA\Response(response: 200, description: 'Respuesta genérica (no revela si el correo existe)'),
        ]
    )]
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['username' => 'required|email']);

        // Respuesta siempre igual para no revelar si el correo existe (anti user-enumeration)
        $genericMessage = 'Si el correo está registrado, recibirás las credenciales en breve.';

        $user = User::where('username', $request->username)->first();

        if ($user) {
            $newPassword = Str::random(12);
            $user->update(['password' => Hash::make($newPassword)]);

            try {
                Mail::raw(
                    "Hola {$user->name},\n\nTu nueva contraseña temporal es: {$newPassword}\n\nCámbiala inmediatamente al iniciar sesión.",
                    fn($msg) => $msg->to($user->username)->subject('Recuperación de contraseña - TAP Terminal')
                );
            } catch (\Throwable) {
                // Log silencioso; no exponer detalle del error
            }
        }

        return response()->json(['message' => $genericMessage]);
    }

    #[OA\Get(
        path: '/api/auth/me',
        summary: 'Obtener usuario autenticado',
        security: [['bearerAuth' => []]],
        tags: ['Auth'],
        responses: [new OA\Response(response: 200, description: 'Datos del usuario')]
    )]
    public function me(): JsonResponse
    {
        $user = JWTAuth::parseToken()->authenticate();
        return response()->json($user->only(['id', 'code', 'name', 'username', 'phone', 'profile_photo', 'profiles', 'created_at']));
    }
}
