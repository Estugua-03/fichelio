import { Routes } from '@angular/router';
import { authGuard } from './shared/guards/auth.guard';

export const routes: Routes = [
  { path: '', title: 'Fichélio · Bibliothèque étudiante', loadComponent: () => import('./components/landing-page/landing-page').then(m => m.LandingPageComponent) },
  { path: 'accueil', title: 'Accueil · Fichélio', canActivate: [authGuard], loadComponent: () => import('./components/dashboard-page/dashboard-page').then(m => m.DashboardPageComponent) },
  { path: 'explorer', title: 'Explorer · Fichélio', loadComponent: () => import('./components/explore-page/explore-page').then(m => m.ExplorePageComponent) },
  { path: 'mes-ressources', title: 'Mes ressources · Fichélio', canActivate: [authGuard], data: { view: 'mine' }, loadComponent: () => import('./components/collection-page/collection-page').then(m => m.CollectionPageComponent) },
  { path: 'partages', title: 'Partagés avec moi · Fichélio', canActivate: [authGuard], data: { view: 'shared' }, loadComponent: () => import('./components/collection-page/collection-page').then(m => m.CollectionPageComponent) },
  { path: 'deposer', title: 'Déposer · Fichélio', canActivate: [authGuard], loadComponent: () => import('./components/resource-form/resource-form').then(m => m.ResourceFormComponent) },
  { path: 'ressources/:id/modifier', title: 'Modifier · Fichélio', canActivate: [authGuard], loadComponent: () => import('./components/resource-form/resource-form').then(m => m.ResourceFormComponent) },
  { path: 'ressources/:id', title: 'Ressource · Fichélio', loadComponent: () => import('./components/resource-page/resource-page').then(m => m.ResourcePageComponent) },
  { path: 'amis', title: 'Amis · Fichélio', canActivate: [authGuard], loadComponent: () => import('./components/friends-page/friends-page').then(m => m.FriendsPageComponent) },
  { path: 'profil', title: 'Mon profil · Fichélio', canActivate: [authGuard], loadComponent: () => import('./components/profile-page/profile-page').then(m => m.ProfilePageComponent) },
  { path: 'login', title: 'Connexion · Fichélio', loadComponent: () => import('./components/login-page/login-page').then(m => m.LoginPageComponent) },
  { path: 'inscription', title: 'Inscription · Fichélio', loadComponent: () => import('./components/register-page/register-page').then(m => m.RegisterPageComponent) },
  { path: 'projet', title: 'Projet · Fichélio', loadComponent: () => import('./components/about-page/about-page').then(m => m.AboutPageComponent) },
  { path: 'acces-refuse', title: 'Accès refusé · Fichélio', data: { forbidden: true }, loadComponent: () => import('./components/status-page/status-page').then(m => m.StatusPageComponent) },
  { path: '**', title: 'Page introuvable · Fichélio', loadComponent: () => import('./components/status-page/status-page').then(m => m.StatusPageComponent) },
];
