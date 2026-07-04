import { Component, inject, OnInit, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DatePipe } from '@angular/common';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models';
import { UserFormComponent } from '../form/user-form.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [MatTableModule, MatButtonModule, MatIconModule, MatTooltipModule, DatePipe],
  template: `
    <div class="page-header">
      <h2 class="page-title">Usuarios</h2>
      <div class="actions">
        <button class="btn-export btn-pdf" (click)="service.exportPdf()">PDF</button>
        <button class="btn-export btn-excel" (click)="service.exportExcel()">Excel</button>
        <button class="btn-new" (click)="openForm()">Nuevo Usuario</button>
      </div>
    </div>

    <div class="table-wrapper mat-elevation-z2">
      <table mat-table [dataSource]="users()">
        <ng-container matColumnDef="code">
          <th mat-header-cell *matHeaderCellDef>Código</th>
          <td mat-cell *matCellDef="let u">{{ u.code }}</td>
        </ng-container>
        <ng-container matColumnDef="username">
          <th mat-header-cell *matHeaderCellDef>Usuario (correo)</th>
          <td mat-cell *matCellDef="let u">{{ u.username }}</td>
        </ng-container>
        <ng-container matColumnDef="name">
          <th mat-header-cell *matHeaderCellDef>Nombre</th>
          <td mat-cell *matCellDef="let u">{{ u.name }}</td>
        </ng-container>
        <ng-container matColumnDef="created_at">
          <th mat-header-cell *matHeaderCellDef>Fecha de Creación</th>
          <td mat-cell *matCellDef="let u">{{ u.created_at | date:'dd/MM/yyyy HH:mm' }}</td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef>Acciones</th>
          <td mat-cell *matCellDef="let u">
            <div class="action-btns">
              <button class="action-btn view" matTooltip="Ver detalle" (click)="openForm(u, true)">
                <mat-icon>visibility</mat-icon>
              </button>
              <button class="action-btn edit" matTooltip="Editar" (click)="openForm(u)">
                <mat-icon>edit</mat-icon>
              </button>
              <button class="action-btn delete" matTooltip="Eliminar" (click)="delete(u)">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns;"></tr>
      </table>
    </div>
  `,
  styles: [`
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
    .page-title { font-size: 1.5rem; font-weight: 700; margin: 0; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; }

    .btn-export {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 0 16px; height: 36px; border-radius: 6px;
      font-size: 0.85rem; font-weight: 600; border: none; cursor: pointer;
      transition: opacity .2s;
    }
    .btn-export:hover { opacity: .85; }
    .btn-export mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .btn-pdf   { background: #c62828; color: #fff; }
    .btn-excel { background: #2e7d32; color: #fff; }

    .btn-new {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 0 16px; height: 36px; border-radius: 6px;
      font-size: 0.85rem; font-weight: 700; border: none; cursor: pointer;
      background: #1a1a2e; color: #f5b800; transition: opacity .2s;
    }
    .btn-new:hover { opacity: .85; }
    .btn-new mat-icon { font-size: 20px; width: 20px; height: 20px; }

    .table-wrapper { border-radius: 8px; overflow: hidden; background: white; }
    table { width: 100%; table-layout: fixed; }
    th.mat-header-cell { background: #1a1a2e; color: #f5b800; font-weight: 700; font-size: 0.82rem; letter-spacing: .3px; }

    .mat-column-code       { width: 110px; }
    .mat-column-created_at { width: 190px; white-space: nowrap; }
    .mat-column-actions    { width: 125px; }

    .mat-column-created_at.mat-header-cell,
    .mat-column-created_at.mat-cell { white-space: nowrap; }

    .mat-column-username, .mat-column-name {
      white-space: normal; word-break: break-all; line-height: 1.4;
      padding-top: 10px; padding-bottom: 10px;
    }

    .action-btns { display: flex; gap: 5px; align-items: center; }
    .action-btn {
      display: inline-flex; align-items: center; justify-content: center;
      width: 34px; height: 34px; border-radius: 6px;
      border: none; cursor: pointer; transition: filter .15s; overflow: visible;
    }
    .action-btn:hover { filter: brightness(1.15); }
    .action-btn mat-icon { font-size: 20px; width: 20px; height: 20px; line-height: 20px; color: #fff; }
    .action-btn.view   { background: #1565c0; }
    .action-btn.edit   { background: #e65100; }
    .action-btn.delete { background: #b71c1c; }
  `]
})
export class UserListComponent implements OnInit {
  service = inject(UserService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);

  users = signal<User[]>([]);
  columns = ['code', 'username', 'name', 'created_at', 'actions'];

  ngOnInit() { this.load(); }

  load() {
    this.service.getAll().subscribe(data => this.users.set(data));
  }

  openForm(user?: User, readonly = false) {
    const ref = this.dialog.open(UserFormComponent, {
      width: '520px',
      data: { user, readonly },
    });
    ref.afterClosed().subscribe(saved => { if (saved) this.load(); });
  }

  delete(user: User) {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { message: `¿Eliminar al usuario "${user.name}"?` },
    });
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      this.service.delete(user._id).subscribe({
        next: () => { this.snack.open('Usuario eliminado', 'OK', { duration: 3000 }); this.load(); },
        error: () => this.snack.open('Error al eliminar', 'OK', { duration: 3000 }),
      });
    });
  }
}
