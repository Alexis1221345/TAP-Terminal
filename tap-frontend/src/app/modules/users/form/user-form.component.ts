import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DatePipe } from '@angular/common';
import { UserService } from '../../../core/services/user.service';
import { ProfileService } from '../../../core/services/profile.service';
import { Profile, User } from '../../../core/models';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatButtonModule, MatSelectModule, MatChipsModule, DatePipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ title }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">

        @if (data.user) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Código</mat-label>
            <input matInput [value]="data.user.code" readonly />
          </mat-form-field>
        }

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Nombre completo</mat-label>
          <input matInput formControlName="name" [readonly]="data.readonly" />
          @if (form.get('name')?.invalid && form.get('name')?.touched) {
            <mat-error>Nombre requerido</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Correo electrónico (usuario)</mat-label>
          <input matInput formControlName="username" type="email" [readonly]="data.readonly" />
          @if (form.get('username')?.invalid && form.get('username')?.touched) {
            <mat-error>Correo válido requerido</mat-error>
          }
        </mat-form-field>

        @if (!data.readonly) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Contraseña {{ data.user ? '(dejar vacío para no cambiar)' : '' }}</mat-label>
            <input matInput type="password" formControlName="password" />
            @if (form.get('password')?.invalid && form.get('password')?.touched) {
              <mat-error>Mínimo 6 caracteres</mat-error>
            }
          </mat-form-field>
        }

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Teléfono (opcional, incluir código de país)</mat-label>
          <input matInput formControlName="phone" placeholder="+521234567890" [readonly]="data.readonly" />
          @if (form.get('phone')?.invalid && form.get('phone')?.touched) {
            <mat-error>Formato inválido (ej: +521234567890)</mat-error>
          }
        </mat-form-field>

        <!-- Foto de perfil -->
        @if (!data.readonly) {
          <div class="photo-upload">
            <label>Foto de perfil *</label>
            <input type="file" accept="image/*" (change)="onFileChange($event)" />
            @if (photoPreview()) {
              <img [src]="photoPreview()" class="preview" alt="preview" />
            } @else if (data.user?.profile_photo) {
              <img [src]="data.user?.profile_photo" class="preview" alt="foto actual" />
            }
          </div>
        } @else if (data.user?.profile_photo) {
          <div class="photo-upload">
            <label>Foto de perfil</label>
            <img [src]="data.user!.profile_photo" class="preview" alt="foto" />
          </div>
        }

        <!-- Fecha de creación (solo en detalle) -->
        @if (data.readonly && data.user?.created_at) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Fecha de creación</mat-label>
            <input matInput [value]="data.user!.created_at | date:'dd/MM/yyyy HH:mm'" readonly />
          </mat-form-field>
        }

        <!-- Perfiles: selector en edición, lista de chips en detalle -->
        @if (!data.readonly) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Perfiles asignados</mat-label>
            <mat-select formControlName="profiles" multiple>
              @for (p of profiles(); track p._id) {
                <mat-option [value]="p._id">{{ p.name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        } @else {
          <div class="profiles-detail">
            <label>Perfiles relacionados</label>
            <div class="chip-list">
              @for (p of assignedProfiles(); track p._id) {
                <mat-chip>{{ p.name }}</mat-chip>
              } @empty {
                <span class="empty-label">Sin perfiles asignados</span>
              }
            </div>
          </div>
        }

      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      @if (!data.readonly) {
        <button mat-raised-button color="primary" (click)="save()">Guardar</button>
      }
    </mat-dialog-actions>
  `,
  styles: [`
    .form-grid { display: flex; flex-direction: column; gap: 4px; min-width: 420px; }
    .full-width { width: 100%; }
    .photo-upload { margin-bottom: 12px; }
    .photo-upload label { font-size: 0.85rem; color: #666; display: block; margin-bottom: 8px; }
    .preview { width: 80px; height: 80px; border-radius: 50%; object-fit: cover; display: block; margin-top: 8px; }
    .profiles-detail { margin-bottom: 12px; }
    .profiles-detail label { font-size: 0.85rem; color: #666; display: block; margin-bottom: 8px; }
    .chip-list { display: flex; gap: 8px; flex-wrap: wrap; }
    .empty-label { font-size: 0.85rem; color: #999; }
  `]
})
export class UserFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private profileService = inject(ProfileService);
  private ref = inject(MatDialogRef<UserFormComponent>);
  private snack = inject(MatSnackBar);
  data: { user?: User; readonly?: boolean } = inject(MAT_DIALOG_DATA);

  title = this.data.readonly ? 'Detalle de Usuario' : this.data.user ? 'Editar Usuario' : 'Nuevo Usuario';
  profiles = signal<Profile[]>([]);
  photoPreview = signal<string | null>(null);
  private photoUrl: string | null = null;

  assignedProfiles = signal<Profile[]>([]);

  form = this.fb.group({
    name:     [this.data.user?.name ?? '', Validators.required],
    username: [this.data.user?.username ?? '', [Validators.required, Validators.email]],
    password: ['', this.data.user ? Validators.minLength(6) : [Validators.required, Validators.minLength(6)]],
    phone:    [this.data.user?.phone ?? '', [Validators.pattern(/^\+[1-9]\d{1,14}$/)]],
    profiles: [this.data.user?.profiles ?? []],
  });

  ngOnInit() {
    this.profileService.getAll().subscribe(all => {
      this.profiles.set(all);
      if (this.data.readonly && this.data.user?.profiles?.length) {
        this.assignedProfiles.set(all.filter(p => this.data.user!.profiles.includes(p._id)));
      }
    });
  }

  onFileChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = e => this.photoPreview.set(e.target?.result as string);
    reader.readAsDataURL(file);

    this.userService.uploadPhoto(file).subscribe({
      next: res => { this.photoUrl = res.url; },
      error: () => this.snack.open('Error al subir la imagen', 'OK', { duration: 3000 }),
    });
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    const val: Record<string, unknown> = { ...this.form.value };

    if (!val['password']) delete val['password'];
    if (this.photoUrl) val['profile_photo'] = this.photoUrl;
    else if (!this.data.user && !this.photoUrl) {
      this.snack.open('La foto de perfil es requerida', 'OK', { duration: 3000 });
      return;
    }

    const obs = this.data.user
      ? this.userService.update(this.data.user._id, val as Parameters<typeof this.userService.update>[1])
      : this.userService.create(val as Parameters<typeof this.userService.create>[0]);

    obs.subscribe({
      next: () => { this.snack.open('Guardado exitosamente', 'OK', { duration: 3000 }); this.ref.close(true); },
      error: (err) => this.snack.open(err.error?.message ?? 'Error al guardar', 'OK', { duration: 3000 }),
    });
  }
}
