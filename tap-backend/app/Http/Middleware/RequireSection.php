<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\Profile;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Tymon\JWTAuth\Facades\JWTAuth;

class RequireSection
{
    public function handle(Request $request, Closure $next, string $section): Response
    {
        $user = JWTAuth::parseToken()->authenticate();

        if (!$user || empty($user->profiles)) {
            return response()->json(['message' => 'Acceso denegado'], 403);
        }

        $profiles = Profile::whereIn('_id', $user->profiles)->get();

        $hasAccess = $profiles->contains(
            fn(Profile $p) => in_array($section, $p->sections ?? [], true)
        );

        if (!$hasAccess) {
            return response()->json(['message' => 'No tienes permiso para acceder a esta sección'], 403);
        }

        return $next($request);
    }
}
