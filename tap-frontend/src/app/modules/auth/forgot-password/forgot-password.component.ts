import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="wrapper">
      <mat-card class="card">
        <mat-card-header>
          <div class="header">
            <h2>Recuperar contraseña</h2>
            <p>Te enviaremos una nueva contraseña a tu correo</p>
          </div>
        </mat-card-header>

        <mat-card-content>
          @if (!sent) {
            <form [formGroup]="form" (ngSubmit)="submit()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Correo electrónico</mat-label>
                <input matInput formControlName="username" type="email" />
                <mat-icon matSuffix>email</mat-icon>
                @if (form.get('username')?.invalid && form.get('username')?.touched) {
                  <mat-error>Ingresa un correo válido</mat-error>
                }
              </mat-form-field>
              @if (error) { <p class="error-msg">{{ error }}</p> }
              <button mat-raised-button color="primary" type="submit" class="full-width">Enviar</button>
            </form>
          } @else {
            <div class="success">
              <mat-icon class="success-icon">check_circle</mat-icon>
              <p>Revisa tu correo, te enviamos las credenciales.</p>
            </div>
          }
        </mat-card-content>

        <mat-card-actions>
          <a routerLink="/auth/login" class="back-link">
            <mat-icon>arrow_back</mat-icon> Volver al login
          </a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .wrapper { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); }
    .card { width: 100%; max-width: 400px; padding: 24px; }
    .header { text-align: center; width: 100%; }
    .header h2 { font-weight: 700; color: #1a1a1a; }
    .full-width { width: 100%; }
    .error-msg { color: #e53935; font-size: 0.85rem; margin-bottom: 8px; }
    .success { text-align: center; padding: 16px; }
    .success-icon { font-size: 48px; color: #4caf50; width: 48px; height: 48px; }
    .back-link { display: flex; align-items: center; gap: 4px; color: #666; text-decoration: none; }
    mat-card-actions { padding: 8px 16px 16px; }
  `]
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  form = this.fb.group({ username: ['', [Validators.required, Validators.email]] });
  sent = false;
  error = '';

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.auth.forgotPassword(this.form.value.username!).subscribe({
      next: () => this.sent = true,
      error: (err) => this.error = err.error?.message ?? 'Error al procesar solicitud',
    });
  }
}
