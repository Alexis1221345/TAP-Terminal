<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Profile;
use App\Models\User;
use App\Services\AuditService;
use App\Services\CodeGeneratorService;
use App\Services\ExportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use OpenApi\Attributes as OA;

#[OA\Tag(name: 'Users', description: 'Gestión de usuarios')]
class UserController extends Controller
{
    public function __construct(
        private readonly AuditService $auditService,
        private readonly CodeGeneratorService $codeGenerator,
        private readonly ExportService $exportService,
    ) {}

    #[OA\Get(
        path: '/api/users',
        summary: 'Listar usuarios',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        responses: [new OA\Response(response: 200, description: 'Lista de usuarios')]
    )]
    public function index(): JsonResponse
    {
        $users = User::orderBy('created_at', 'desc')
            ->get(['_id', 'code', 'name', 'username', 'phone', 'profile_photo', 'profiles', 'created_at']);

        return response()->json($users);
    }

    #[OA\Post(
        path: '/api/users',
        summary: 'Crear usuario',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                required: ['name', 'username', 'password', 'profile_photo'],
                properties: [
                    new OA\Property(property: 'name', type: 'string'),
                    new OA\Property(property: 'username', type: 'string', format: 'email'),
                    new OA\Property(property: 'password', type: 'string'),
                    new OA\Property(property: 'phone', type: 'string', example: '+521234567890'),
                    new OA\Property(property: 'profiles', type: 'array', items: new OA\Items(type: 'string')),
                ]
            )
        ),
        responses: [new OA\Response(response: 201, description: 'Usuario creado')]
    )]
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'          => 'required|string|max:255',
            'username'      => 'required|email|unique:mongodb.users,username',
            'password'      => 'required|string|min:8',
            'phone'         => ['nullable', 'string', 'regex:/^\+[1-9]\d{1,14}$/'],
            'profiles'      => 'nullable|array',
            'profiles.*'    => 'string',
            'profile_photo' => 'required|string',
        ]);

        // Validar que los profile IDs existen en BD (anti mass-assignment de perfiles fantasma)
        if (!empty($validated['profiles'])) {
            $existingCount = Profile::whereIn('_id', $validated['profiles'])->count();
            if ($existingCount !== count($validated['profiles'])) {
                return response()->json(['message' => 'Uno o más perfiles no existen'], 422);
            }
        }

        $validated['code']     = $this->codeGenerator->generateUserCode();
        $validated['password'] = Hash::make($validated['password']);

        $user = User::create($validated);

        $data = $user->only(['id', 'code', 'name', 'username', 'phone', 'profile_photo', 'profiles', 'created_at']);
        $this->auditService->log('users', (string) $user->id, 'create', null, $data);

        return response()->json($data, 201);
    }

    #[OA\Get(
        path: '/api/users/{id}',
        summary: 'Ver detalle de usuario',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [
            new OA\Response(response: 200, description: 'Detalle del usuario'),
            new OA\Response(response: 404, description: 'No encontrado'),
        ]
    )]
    public function show(string $id): JsonResponse
    {
        $user = User::findOrFail($id);
        return response()->json($user->only(['id', 'code', 'name', 'username', 'phone', 'profile_photo', 'profiles', 'created_at']));
    }

    #[OA\Put(
        path: '/api/users/{id}',
        summary: 'Actualizar usuario',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [
            new OA\Response(response: 200, description: 'Usuario actualizado'),
            new OA\Response(response: 403, description: 'Acceso denegado'),
        ]
    )]
    public function update(Request $request, string $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'name'          => 'sometimes|string|max:255',
            'username'      => "sometimes|email|unique:mongodb.users,username,{$id},_id",
            'password'      => 'sometimes|string|min:8',
            'phone'         => ['sometimes', 'nullable', 'string', 'regex:/^\+[1-9]\d{1,14}$/'],
            'profiles'      => 'sometimes|array',
            'profiles.*'    => 'string',
            'profile_photo' => 'sometimes|string',
        ]);

        // Validar que los profile IDs existen (anti mass-assignment)
        if (!empty($validated['profiles'])) {
            $existingCount = Profile::whereIn('_id', $validated['profiles'])->count();
            if ($existingCount !== count($validated['profiles'])) {
                return response()->json(['message' => 'Uno o más perfiles no existen'], 422);
            }
        }

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        }

        $before = $user->only(['id', 'code', 'name', 'username', 'phone', 'profile_photo', 'profiles', 'created_at']);
        $user->update($validated);
        $after = $user->fresh()->only(['id', 'code', 'name', 'username', 'phone', 'profile_photo', 'profiles', 'created_at']);

        $this->auditService->log('users', $id, 'update', $before, $after);

        return response()->json($after);
    }

    #[OA\Delete(
        path: '/api/users/{id}',
        summary: 'Eliminar usuario',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [
            new OA\Response(response: 200, description: 'Usuario eliminado'),
            new OA\Response(response: 403, description: 'No puedes eliminarte a ti mismo'),
        ]
    )]
    public function destroy(string $id): JsonResponse
    {
        // Prevenir auto-eliminación
        if ((string) Auth::id() === $id) {
            return response()->json(['message' => 'No puedes eliminar tu propio usuario'], 403);
        }

        $user = User::findOrFail($id);
        $before = $user->only(['id', 'code', 'name', 'username', 'phone', 'profile_photo', 'profiles', 'created_at']);
        $user->delete();

        $this->auditService->log('users', $id, 'delete', $before, null);

        return response()->json(['message' => 'Usuario eliminado']);
    }

    public function uploadPhoto(Request $request): JsonResponse
    {
        $request->validate([
            'photo' => 'required|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        $path = $request->file('photo')->store('profiles', 'public');
        $url  = Storage::url($path);

        return response()->json(['url' => $url]);
    }

    public function exportPdf()
    {
        $users = User::orderBy('created_at', 'desc')
            ->get(['_id', 'code', 'name', 'username', 'phone', 'profile_photo', 'profiles', 'created_at']);
        return $this->exportService->exportPdf('exports.users-pdf', ['users' => $users], 'usuarios');
    }

    public function exportExcel()
    {
        $users = User::orderBy('created_at', 'desc')
            ->get(['_id', 'code', 'name', 'username', 'created_at']);

        $headers = ['Código', 'Usuario', 'Nombre', 'Fecha de Creación'];
        $rows    = $users->map(fn($u) => [
            $u->code,
            $u->username,
            $u->name,
            $u->created_at?->format('d/m/Y H:i'),
        ])->toArray();

        return $this->exportService->exportExcel($headers, $rows, 'usuarios');
    }
}
