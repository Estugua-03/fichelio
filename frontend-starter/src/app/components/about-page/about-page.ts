import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  template: `
    <div class="page-wrap narrow">
      <a class="back-link" routerLink="/">← Accueil</a>
      <section class="panel prose">
        <h1>À propos de Fichélio</h1>
        <p>Fichélio est une bibliothèque collaborative réalisée en Master 1 MIAGE dans le cadre du TP4 de programmation web.</p>
        <h2>Ressources et droits d’accès</h2>
        <p>Les documents publics sont consultables par tous. Pour partager un document privé, choisissez les amis à qui vous souhaitez donner accès. Vous pouvez retirer cet accès à tout moment. Une copie déjà téléchargée reste sur l’appareil qui l’a reçue.</p>
        <h2>Données du profil</h2>
        <p>Votre nom public vous identifie auprès des autres étudiants. Votre e-mail reste réservé à votre compte.</p>
      </section>
    </div>
  `,
})
export class AboutPageComponent {}
