import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="login-wrapper">
      <mat-card class="login-card">
        <mat-card-header>
          <div class="logo-header">
            <h1 class="brand">TAP Terminal</h1>
            <p class="subtitle">Sistema de Gestión</p>
          </div>
        </mat-card-header>

        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Correo electrónico</mat-label>
              <input matInput formControlName="username" type="email" autocomplete="username" />
              <mat-icon matSuffix>email</mat-icon>
              @if (form.get('username')?.invalid && form.get('username')?.touched) {
                <mat-error>Ingresa un correo válido</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Contraseña</mat-label>
              <input matInput [type]="showPass ? 'text' : 'password'" formControlName="password" autocomplete="current-password" />
              <button mat-icon-button matSuffix type="button" (click)="showPass = !showPass">
                <mat-icon>{{ showPass ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (form.get('password')?.invalid && form.get('password')?.touched) {
                <mat-error>La contraseña es requerida</mat-error>
              }
            </mat-form-field>

            @if (error) {
              <p class="error-msg">{{ error }}</p>
            }

            <button mat-raised-button color="primary" type="submit" class="full-width login-btn" [disabled]="loading">
              @if (loading) {
                <mat-spinner diameter="20" />
              } @else {
                Iniciar Sesión
              }
            </button>
          </form>
        </mat-card-content>

        <mat-card-actions>
          <a routerLink="/auth/forgot-password" class="forgot-link">¿Olvidaste tu contraseña?</a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .login-wrapper { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); }
    .login-card { width: 100%; max-width: 400px; padding: 24px; }
    .logo-header { text-align: center; width: 100%; padding: 16px 0; }
    .brand { font-size: 2rem; font-weight: 800; color: #f5b800; margin: 0; }
    .subtitle { color: #666; margin: 4px 0 0; }
    .full-width { width: 100%; margin-bottom: 12px; }
    .login-btn { height: 48px; font-size: 1rem; background: #f5b800 !important; color: #1a1a1a !important; }
    .error-msg { color: #e53935; font-size: 0.85rem; margin-bottom: 8px; text-align: center; }
    .forgot-link { display: block; text-align: center; color: #666; text-decoration: none; font-size: 0.85rem; }
    .forgot-link:hover { color: #f5b800; }
    mat-card-actions { justify-content: center; padding: 8px 16px 16px; }
  `]
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  form = this.fb.group({
    username: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  showPass = false;
  loading = false;
  error = '';

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    this.loading = true;
    this.error = '';
    const { username, password } = this.form.value;

    this.auth.login(username!, password!).subscribe({
      next: () => this.router.navigate(['/products']),
      error: (err) => {
        this.error = err.error?.message ?? 'Error al iniciar sesión';
        this.loading = false;
      },
    });
  }
}
