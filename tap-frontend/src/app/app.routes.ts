import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/products', pathMatch: 'full' },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () => import('./modules/auth/login/login.component').then(m => m.LoginComponent),
      },
      {
        path: 'forgot-password',
        loadComponent: () => import('./modules/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/components/layout/layout.component').then(m => m.LayoutComponent),
    children: [
      {
        path: 'products',
        loadComponent: () => import('./modules/products/list/product-list.component').then(m => m.ProductListComponent),
      },
      {
        path: 'users',
        loadComponent: () => import('./modules/users/list/user-list.component').then(m => m.UserListComponent),
      },
      {
        path: 'profiles',
        loadComponent: () => import('./modules/profiles/list/profile-list.component').then(m => m.ProfileListComponent),
      },
    ],
  },
  { path: '**', redirectTo: '/products' },
];
