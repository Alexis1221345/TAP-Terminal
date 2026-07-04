import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DatePipe } from '@angular/common';
import { ProfileService } from '../../../core/services/profile.service';
import { Profile, SECTIONS } from '../../../core/models';

@Component({
  selector: 'app-profile-form',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatButtonModule, MatSelectModule, MatChipsModule, DatePipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ title }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">

        @if (data.profile) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Código de perfil</mat-label>
            <input matInput [value]="data.profile.code" readonly />
          </mat-form-field>
        }

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Nombre del perfil</mat-label>
          <input matInput formControlName="name" [readonly]="data.readonly" />
          @if (form.get('name')?.invalid && form.get('name')?.touched) {
            <mat-error>Nombre requerido</mat-error>
          }
        </mat-form-field>

        <!-- Fecha de creación (solo en detalle) -->
        @if (data.readonly && data.profile?.created_at) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Fecha de creación</mat-label>
            <input matInput [value]="data.profile!.created_at | date:'dd/MM/yyyy HH:mm'" readonly />
          </mat-form-field>
        }

        <!-- Secciones: selector en edición, chips en detalle -->
        @if (!data.readonly) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Secciones asignadas</mat-label>
            <mat-select formControlName="sections" multiple>
              @for (s of sections; track s.key) {
                <mat-option [value]="s.key">{{ s.label }}</mat-option>
              }
            </mat-select>
            @if (form.get('sections')?.invalid && form.get('sections')?.touched) {
              <mat-error>Selecciona al menos una sección</mat-error>
            }
          </mat-form-field>
        } @else {
          <div class="sections-detail">
            <label>Secciones relacionadas</label>
            <div class="chip-list">
              @for (s of data.profile!.sections; track s) {
                <mat-chip>{{ labelFor(s) }}</mat-chip>
              } @empty {
                <span class="empty-label">Sin secciones asignadas</span>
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
    .form-grid { display: flex; flex-direction: column; gap: 4px; min-width: 380px; }
    .full-width { width: 100%; }
    .sections-detail { margin-bottom: 12px; }
    .sections-detail label { font-size: 0.85rem; color: #666; display: block; margin-bottom: 8px; }
    .chip-list { display: flex; gap: 8px; flex-wrap: wrap; }
    .empty-label { font-size: 0.85rem; color: #999; }
  `]
})
export class ProfileFormComponent {
  private fb = inject(FormBuilder);
  private service = inject(ProfileService);
  private ref = inject(MatDialogRef<ProfileFormComponent>);
  private snack = inject(MatSnackBar);
  data: { profile?: Profile; readonly?: boolean } = inject(MAT_DIALOG_DATA);

  title = this.data.readonly ? 'Detalle de Perfil' : this.data.profile ? 'Editar Perfil' : 'Nuevo Perfil';
  sections = SECTIONS;

  form = this.fb.group({
    name:     [this.data.profile?.name ?? '', Validators.required],
    sections: [this.data.profile?.sections ?? [], [Validators.required, Validators.minLength(1)]],
  });

  labelFor(key: string): string {
    return SECTIONS.find(s => s.key === key)?.label ?? key;
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const val = this.form.value as { name: string; sections: string[] };

    const obs = this.data.profile
      ? this.service.update(this.data.profile._id, val)
      : this.service.create(val);

    obs.subscribe({
      next: () => { this.snack.open('Guardado exitosamente', 'OK', { duration: 3000 }); this.ref.close(true); },
      error: (err) => this.snack.open(err.error?.message ?? 'Error al guardar', 'OK', { duration: 3000 }),
    });
  }
}
