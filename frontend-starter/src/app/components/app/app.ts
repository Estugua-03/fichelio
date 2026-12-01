import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../shared/services/auth.service';
import { initials } from '../../shared/utils/library';
import { IconComponent } from '../icon/icon';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, IconComponent],
  templateUrl: './app.html',
})
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly initials = computed(() => initials(this.auth.currentUser()?.name));
  readonly menu = signal(false);
  readonly account = signal(false);
  readonly links = [
    { label: 'Accueil', path: '/accueil', icon: 'home' },
    { label: 'Explorer', path: '/explorer', icon: 'compass' },
    { label: 'Mes ressources', path: '/mes-ressources', icon: 'folder' },
    { label: 'Partagés avec moi', path: '/partages', icon: 'share' },
    { label: 'Amis', path: '/amis', icon: 'people' },
    { label: 'Mon profil', path: '/profil', icon: 'user' },
  ] as const;

  constructor() {
    if (this.auth.token() && !this.auth.currentUser()) {
      this.auth.profile().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        error: () => { /* L'intercepteur gère l'expiration de session. */ },
      });
    }
    this.router.events.pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.menu.set(false);
        this.account.set(false);
      },
    });
  }

  search(value: string) {
    const q = value.trim().slice(0, 100);
    void this.router.navigate(['/explorer'], { queryParams: q ? { q } : {} });
  }

  logout() {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }
}
