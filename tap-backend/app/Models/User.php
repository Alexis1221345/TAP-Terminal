<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Notifications\Notifiable;
use MongoDB\Laravel\Auth\User as MongoAuthenticatable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class User extends MongoAuthenticatable implements JWTSubject
{
    use Notifiable;

    protected $connection = 'mongodb';
    protected $collection = 'users';

    protected $fillable = [
        'code',
        'name',
        'username',
        'password',
        'phone',
        'profile_photo',
        'profiles',
    ];

    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'profiles' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims(): array
    {
        return [
            'name' => $this->name,
            'username' => $this->username,
            'profiles' => $this->profiles ?? [],
        ];
    }
}
