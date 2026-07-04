<?php

namespace Database\Seeders;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Profile::truncate();
        User::truncate();

        $adminProfile = Profile::create([
            'code' => 'PROF-0001',
            'name' => 'Administrador',
            'sections' => ['products', 'users', 'profiles'],
        ]);

        User::create([
            'code' => 'USR-0001',
            'name' => 'Alexis Morfin',
            'username' => 'admin@tap.com',
            'password' => Hash::make('Alexis0912'),
            'phone' => '+521000000000',
            'profile_photo' => null,
            'profiles' => [$adminProfile->id],
        ]);
    }
}
