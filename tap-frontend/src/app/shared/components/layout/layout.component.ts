import { Component, inject, computed, OnInit, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../../../core/services/profile.service';
import { Profile, SECTIONS } from '../../../core/models';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    RouterOutlet, RouterLink, RouterLinkActive,
    MatToolbarModule, MatSidenavModule, MatListModule,
    MatIconModule, MatButtonModule, MatMenuModule,
  ],
  template: `
    <mat-sidenav-container class="sidenav-container">
      <mat-sidenav mode="side" opened class="sidenav">
        <div class="logo-area">
          <img src="/logo.jpeg" alt="TAP" class="logo-img" />
          <span class="logo-text">TAP Terminal</span>
        </div>
        <mat-nav-list>
          @for (section of visibleSections(); track section.key) {
            <a mat-list-item [routerLink]="'/' + section.key" routerLinkActive="active-link">
              <mat-icon matListItemIcon>{{ iconFor(section.key) }}</mat-icon>
              <span matListItemTitle>{{ section.label }}</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar color="primary" class="toolbar">
          <span class="spacer"></span>
          <button mat-button [matMenuTriggerFor]="menu">
            <mat-icon>account_circle</mat-icon>
            {{ user()?.name }}
          </button>
          <mat-menu #menu="matMenu">
            <button mat-menu-item (click)="auth.logout()">
              <mat-icon>logout</mat-icon>
              Cerrar sesión
            </button>
          </mat-menu>
        </mat-toolbar>

        <main class="content">
          <router-outlet />
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .sidenav-container { height: 100vh; }
    .sidenav { width: 220px; background: #1a1a2e; color: white; }
    .logo-area { padding: 16px; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .logo-img { width: 38px; height: 38px; object-fit: contain; border-radius: 4px; }
    .logo-text { font-size: 1.1rem; font-weight: 700; color: #f5b800; }
    .toolbar { background: #f5b800; color: #1a1a1a; }
    .spacer { flex: 1; }
    .content { padding: 24px; background: #f5f5f5; min-height: calc(100vh - 64px); }
    mat-nav-list a { color: rgba(255,255,255,0.8); }
    .active-link { background: rgba(245,184,0,0.2); color: #f5b800 !important; }
    mat-icon[matListItemIcon] { color: inherit; }
  `]
})
export class LayoutComponent implements OnInit {
  auth = inject(AuthService);
  private profileService = inject(ProfileService);

  user = this.auth.currentUser;
  private allProfiles = signal<Profile[]>([]);

  ngOnInit() {
    this.profileService.getAll().subscribe(p => this.allProfiles.set(p));
  }

  visibleSections = computed(() => {
    const userProfileIds: string[] = this.user()?.profiles ?? [];
    if (!userProfileIds.length) return [];

    const accessibleSections = new Set<string>();
    for (const profile of this.allProfiles()) {
      if (userProfileIds.includes(profile._id)) {
        for (const section of profile.sections ?? []) {
          accessibleSections.add(section);
        }
      }
    }

    return SECTIONS.filter(s => accessibleSections.has(s.key));
  });

  iconFor(key: string): string {
    const map: Record<string, string> = { products: 'inventory_2', users: 'group', profiles: 'manage_accounts' };
    return map[key] ?? 'circle';
  }
}
