import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../core/models';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ title }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        @if (data.product) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Código</mat-label>
            <input matInput [value]="data.product.code" readonly />
          </mat-form-field>
        }
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Nombre</mat-label>
          <input matInput formControlName="name" [readonly]="data.readonly" />
          @if (form.get('name')?.invalid && form.get('name')?.touched) {
            <mat-error>Nombre requerido</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Marca</mat-label>
          <input matInput formControlName="brand" [readonly]="data.readonly" />
          @if (form.get('brand')?.invalid && form.get('brand')?.touched) {
            <mat-error>Marca requerida</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Precio (máx 999)</mat-label>
          <input matInput type="number" formControlName="price" [readonly]="data.readonly" min="1" max="999" />
          @if (form.get('price')?.invalid && form.get('price')?.touched) {
            <mat-error>Precio requerido (1-999)</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      @if (!data.readonly) {
        <button mat-raised-button color="primary" (click)="save()">Guardar</button>
      }
    </mat-dialog-actions>
  `,
  styles: [`.form-grid { display: flex; flex-direction: column; gap: 4px; min-width: 360px; } .full-width { width: 100%; }`]
})
export class ProductFormComponent {
  private fb = inject(FormBuilder);
  private service = inject(ProductService);
  private ref = inject(MatDialogRef<ProductFormComponent>);
  private snack = inject(MatSnackBar);
  data: { product?: Product; readonly?: boolean } = inject(MAT_DIALOG_DATA);

  title = this.data.readonly ? 'Ver Producto' : this.data.product ? 'Editar Producto' : 'Nuevo Producto';

  form = this.fb.group({
    name: [this.data.product?.name ?? '', Validators.required],
    brand: [this.data.product?.brand ?? '', Validators.required],
    price: [this.data.product?.price ?? null, [Validators.required, Validators.min(1), Validators.max(999)]],
  });

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const val = this.form.value as { name: string; brand: string; price: number };

    const obs = this.data.product
      ? this.service.update(this.data.product._id, val)
      : this.service.create(val);

    obs.subscribe({
      next: () => { this.snack.open('Guardado exitosamente', 'OK', { duration: 3000 }); this.ref.close(true); },
      error: (err) => this.snack.open(err.error?.message ?? 'Error al guardar', 'OK', { duration: 3000 }),
    });
  }
}
