<?php

declare(strict_types=1);

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class Profile extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'profiles';

    protected $fillable = [
        'code',
        'name',
        'sections',
    ];

    protected $casts = [
        'sections' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];
}
