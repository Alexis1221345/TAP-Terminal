<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Product;
use App\Models\Profile;
use App\Models\User;

class CodeGeneratorService
{
    public function generateProductCode(): string
    {
        $last = Product::orderBy('created_at', 'desc')->first();
        $number = $last ? ((int) substr($last->code, 5)) + 1 : 1;
        return 'PROD-' . str_pad((string) $number, 4, '0', STR_PAD_LEFT);
    }

    public function generateUserCode(): string
    {
        $last = User::orderBy('created_at', 'desc')->first();
        $number = $last ? ((int) substr($last->code, 4)) + 1 : 1;
        return 'USR-' . str_pad((string) $number, 4, '0', STR_PAD_LEFT);
    }

    public function generateProfileCode(): string
    {
        $last = Profile::orderBy('created_at', 'desc')->first();
        $number = $last ? ((int) substr($last->code, 5)) + 1 : 1;
        return 'PROF-' . str_pad((string) $number, 4, '0', STR_PAD_LEFT);
    }
}
