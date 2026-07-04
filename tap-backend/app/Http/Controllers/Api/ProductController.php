<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Services\AuditService;
use App\Services\CodeGeneratorService;
use App\Services\ExportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use OpenApi\Attributes as OA;

#[OA\Tag(name: 'Products', description: 'Gestión de productos')]
class ProductController extends Controller
{
    public function __construct(
        private readonly AuditService $auditService,
        private readonly CodeGeneratorService $codeGenerator,
        private readonly ExportService $exportService,
    ) {}

    #[OA\Get(
        path: '/api/products',
        summary: 'Listar productos',
        security: [['bearerAuth' => []]],
        tags: ['Products'],
        responses: [new OA\Response(response: 200, description: 'Lista de productos')]
    )]
    public function index(): JsonResponse
    {
        $products = Product::orderBy('created_at', 'desc')->get();
        return response()->json($products);
    }

    #[OA\Post(
        path: '/api/products',
        summary: 'Crear producto',
        security: [['bearerAuth' => []]],
        tags: ['Products'],
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                required: ['name', 'brand', 'price'],
                properties: [
                    new OA\Property(property: 'name', type: 'string'),
                    new OA\Property(property: 'brand', type: 'string'),
                    new OA\Property(property: 'price', type: 'integer', maximum: 999),
                ]
            )
        ),
        responses: [new OA\Response(response: 201, description: 'Producto creado')]
    )]
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'brand' => 'required|string|max:255',
            'price' => 'required|integer|min:1|max:999',
        ]);

        $validated['code'] = $this->codeGenerator->generateProductCode();
        $product = Product::create($validated);
        $this->auditService->log('products', (string) $product->id, 'create', null, $product->toArray());

        return response()->json($product, 201);
    }

    #[OA\Get(
        path: '/api/products/{id}',
        summary: 'Ver producto',
        security: [['bearerAuth' => []]],
        tags: ['Products'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [
            new OA\Response(response: 200, description: 'Producto encontrado'),
            new OA\Response(response: 404, description: 'No encontrado'),
        ]
    )]
    public function show(string $id): JsonResponse
    {
        return response()->json(Product::findOrFail($id));
    }

    #[OA\Put(
        path: '/api/products/{id}',
        summary: 'Actualizar producto',
        security: [['bearerAuth' => []]],
        tags: ['Products'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [new OA\Response(response: 200, description: 'Producto actualizado')]
    )]
    public function update(Request $request, string $id): JsonResponse
    {
        $product = Product::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'brand' => 'sometimes|string|max:255',
            'price' => 'sometimes|integer|min:1|max:999',
        ]);

        $before = $product->toArray();
        $product->update($validated);
        $this->auditService->log('products', $id, 'update', $before, $product->fresh()->toArray());

        return response()->json($product->fresh());
    }

    #[OA\Delete(
        path: '/api/products/{id}',
        summary: 'Eliminar producto',
        security: [['bearerAuth' => []]],
        tags: ['Products'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'string'))],
        responses: [new OA\Response(response: 200, description: 'Producto eliminado')]
    )]
    public function destroy(string $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $before = $product->toArray();
        $product->delete();
        $this->auditService->log('products', $id, 'delete', $before, null);

        return response()->json(['message' => 'Producto eliminado']);
    }

    #[OA\Get(
        path: '/api/products/export/pdf',
        summary: 'Exportar productos en PDF',
        security: [['bearerAuth' => []]],
        tags: ['Products'],
        responses: [new OA\Response(response: 200, description: 'Archivo PDF')]
    )]
    public function exportPdf()
    {
        $products = Product::orderBy('created_at', 'desc')->get();
        return $this->exportService->exportPdf('exports.products-pdf', ['products' => $products], 'productos');
    }

    #[OA\Get(
        path: '/api/products/export/excel',
        summary: 'Exportar productos en Excel',
        security: [['bearerAuth' => []]],
        tags: ['Products'],
        responses: [new OA\Response(response: 200, description: 'Archivo Excel')]
    )]
    public function exportExcel()
    {
        $products = Product::orderBy('created_at', 'desc')->get();

        $headers = ['Código', 'Nombre', 'Marca', 'Precio', 'Fecha de Creación'];
        $rows = $products->map(fn($p) => [
            $p->code,
            $p->name,
            $p->brand,
            $p->price,
            $p->created_at?->format('d/m/Y H:i'),
        ])->toArray();

        return $this->exportService->exportExcel($headers, $rows, 'productos');
    }
}
