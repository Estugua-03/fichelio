import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IconComponent } from '../icon/icon';

@Component({
  imports: [RouterLink, IconComponent],
  template: `
  <div class="page-wrap">
    <section class="empty-state status-page">
      <span class="icon-box"><fl-icon [name]="forbidden ? 'lock' : 'folder'" /></span>
      <h1>{{ forbidden ? 'Accès refusé' : 'Page introuvable' }}</h1>
      <p>{{ forbidden ? 'Votre compte ne dispose pas de cet accès.' : 'Cette adresse ne correspond à aucune page de Fichélio.' }}</p>
      <a routerLink="/explorer" class="button primary">Explorer les ressources</a>
    </section>
  </div>
  `,
})
export class StatusPageComponent {
  readonly forbidden = !!inject(ActivatedRoute).snapshot.data['forbidden'];
}
