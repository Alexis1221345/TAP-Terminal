<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Profile;
use App\Services\AuditService;
use App\Services\CodeGeneratorService;
use App\Services\ExportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * @OA\Tag(name="Profiles", description="Gestión de perfiles de acceso")
 */
class ProfileController extends Controller
{
    public function __construct(
        private readonly AuditService $auditService,
        private readonly CodeGeneratorService $codeGenerator,
        private readonly ExportService $exportService,
    ) {}

    /**
     * @OA\Get(
     *     path="/api/profiles",
     *     tags={"Profiles"},
     *     summary="Listar perfiles",
     *     security={{"bearerAuth":{}}},
     *     @OA\Response(response=200, description="Lista de perfiles")
     * )
     */
    public function index(): JsonResponse
    {
        $profiles = Profile::orderBy('created_at', 'desc')->get();
        return response()->json($profiles);
    }

    /**
     * @OA\Post(
     *     path="/api/profiles",
     *     tags={"Profiles"},
     *     summary="Crear perfil",
     *     security={{"bearerAuth":{}}},
     *     @OA\RequestBody(
     *         @OA\JsonContent(
     *             required={"name","sections"},
     *             @OA\Property(property="name", type="string"),
     *             @OA\Property(property="sections", type="array", @OA\Items(type="string"))
     *         )
     *     ),
     *     @OA\Response(response=201, description="Perfil creado")
     * )
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:mongodb.profiles,name',
            'sections' => 'required|array|min:1',
            'sections.*' => 'string',
        ]);

        $validated['code'] = $this->codeGenerator->generateProfileCode();

        $profile = Profile::create($validated);

        $this->auditService->log('profiles', (string) $profile->id, 'create', null, $profile->toArray());

        return response()->json($profile, 201);
    }

    /**
     * @OA\Get(
     *     path="/api/profiles/{id}",
     *     tags={"Profiles"},
     *     summary="Ver detalle de perfil",
     *     security={{"bearerAuth":{}}},
     *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="string")),
     *     @OA\Response(response=200, description="Perfil encontrado")
     * )
     */
    public function show(string $id): JsonResponse
    {
        $profile = Profile::findOrFail($id);
        return response()->json($profile);
    }

    /**
     * @OA\Put(
     *     path="/api/profiles/{id}",
     *     tags={"Profiles"},
     *     summary="Actualizar perfil",
     *     security={{"bearerAuth":{}}},
     *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="string")),
     *     @OA\Response(response=200, description="Perfil actualizado")
     * )
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $profile = Profile::findOrFail($id);

        $validated = $request->validate([
            'name' => "sometimes|string|max:255|unique:mongodb.profiles,name,{$id},_id",
            'sections' => 'sometimes|array|min:1',
            'sections.*' => 'string',
        ]);

        $before = $profile->toArray();
        $profile->update($validated);

        $this->auditService->log('profiles', $id, 'update', $before, $profile->fresh()->toArray());

        return response()->json($profile->fresh());
    }

    /**
     * @OA\Delete(
     *     path="/api/profiles/{id}",
     *     tags={"Profiles"},
     *     summary="Eliminar perfil",
     *     security={{"bearerAuth":{}}},
     *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="string")),
     *     @OA\Response(response=200, description="Perfil eliminado")
     * )
     */
    public function destroy(string $id): JsonResponse
    {
        $profile = Profile::findOrFail($id);
        $before = $profile->toArray();
        $profile->delete();

        $this->auditService->log('profiles', $id, 'delete', $before, null);

        return response()->json(['message' => 'Perfil eliminado']);
    }

    public function exportPdf()
    {
        $profiles = Profile::orderBy('created_at', 'desc')->get();
        return $this->exportService->exportPdf('exports.profiles-pdf', ['profiles' => $profiles], 'perfiles');
    }

    public function exportExcel()
    {
        $profiles = Profile::orderBy('created_at', 'desc')->get();

        $headers = ['Código', 'Nombre', 'Secciones', 'Fecha de Creación'];
        $rows = $profiles->map(fn($p) => [
            $p->code,
            $p->name,
            implode(', ', $p->sections ?? []),
            $p->created_at?->format('d/m/Y H:i'),
        ])->toArray();

        return $this->exportService->exportExcel($headers, $rows, 'perfiles');
    }
}
