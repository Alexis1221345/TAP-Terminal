<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Support\Facades\Auth;

class AuditService
{
    public function log(string $collection, string $documentId, string $action, ?array $before, ?array $after): void
    {
        $user = Auth::user();

        AuditLog::create([
            'collection' => $collection,
            'document_id' => $documentId,
            'action' => $action,
            'before' => $before,
            'after' => $after,
            'user_id' => $user?->id ?? 'system',
            'user_name' => $user?->name ?? 'system',
        ]);
    }
}
