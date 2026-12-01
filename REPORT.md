# Rapport du TP4 · Fichélio

## Sujet et périmètre

Le sujet enseignant propose de prolonger le prototype utilisateurs/fichiers, de définir les fonctionnalités et interfaces avant de coder, de découper le travail, puis d’écrire des tests unitaires et un rapport. La piste de partage cite les fichiers publics, les nouveautés, les amis, l’activité, la révocation et la recherche.

Fichélio applique cette piste à une bibliothèque universitaire. Les matières et types prédéfinis, le classement, le niveau de détail des droits, l’aperçu PDF/image, la pagination des étudiants, les écrans et l’identité visuelle constituent le périmètre produit. Le [plan](docs/PLAN_PROJET.md) a été écrit avant l’implémentation.

## Travail effectué

| Étape | Réalisation | Vérification |
| --- | --- | --- |
| 1. Audit et préparation | Lecture des deux pages du sujet. Vérification du tag `version-finale` et de la modification locale du prototype. Nouveau dépôt local à partir du commit `686e977`. | Tag annoté vérifié localement. Le dépôt des TP1 à TP3 conserve sa modification et ses remotes. |
| 2. Identité, navigation et ressources | Logo SVG, palette encre et menthe, navigation responsive. Comptes et profil repris. Dépôt multipart, progression, bibliothèque personnelle, édition et suppression. | Tests unitaires de formulaire et de validation, intégration MongoDB, dépôt et suppression depuis Chrome. |
| 3. Exploration et consultation | Recherche accentuellement insensible, filtres, tri et pagination serveur, URL partageable, liste récente, aperçu et téléchargement. | Recherche et filtres en intégration et Chrome. Aperçu PDF ouvert, PNG décodée et téléchargement PDF vérifié. |
| 4. Amis | Recherche d’étudiants, invitations entrantes et sortantes, acceptation, refus, annulation et retrait confirmé. | Tests de transitions, doublons et demandes simultanées. Invitation, acceptation et retrait rejoués dans Chrome. |
| 5. Partages et activité | Attribution à plusieurs amis, révocation individuelle, liste reçue et activité paginée. Droits calculés à partir des amitiés actuelles. | Vérifications avec visiteur, propriétaire, bénéficiaire et autre étudiant. Tests directs sur les fichiers, compteurs, suppression physique, changement de visibilité, retrait et réamitié. |
| 6. Finition | États vides et erreurs, gestion clavier, preuves Chrome, contrat, guide de démonstration et préparation du rendu. | Captures inspectées à 1440 et 390 px, contrôle de débordement à 768 px. Compilation Angular et contrôles Node. |

## Décisions et fichiers

- Les [services Angular](frontend-starter/src/app/shared/services/) centralisent les appels. Les composants lazy-loaded délèguent l’accès aux ressources à `LibraryService` et les comptes à `AuthService`. L’intercepteur ajoute le Bearer de session aux routes concernées. Les formulaires restent modifiables après une erreur d’envoi.
- [L’API Express](backend/src/app.js) reçoit les requêtes. Les [routes de ressources](backend/src/resources.js) contrôlent le propriétaire, la visibilité et les autorisations. [Les routes d’amis](backend/src/friends.js) utilisent une clé de paire unique et des mises à jour conditionnelles. Un partage s’appuie sur l’identifiant d’une amitié précise.
- [Les modèles MongoDB](backend/src/models/) stockent les documents et leurs métadonnées. [Le module fichiers](backend/src/files.js) définit les formats, applique la limite de 20 Mio et vérifie le contenu. [La reprise du stockage](backend/src/maintenance.js) termine les suppressions interrompues. Le [modèle de données](docs/DONNEES.md) indique les index et les limites.
- Les documents, l’illustration d’accueil et les deux versions du logo ont été réalisés pour ce projet. L’interface est en français. Aucune police distante n’est nécessaire au rendu.

## Vérifications du 1er décembre 2026

| Commande | Résultat observé |
| --- | --- |
| `npm test` dans `backend/` | 7 tests réussis, avec Node.js et sans serveur applicatif ni MongoDB. |
| `npm run test:integration` dans `backend/` | 6 scénarios réussis avec MongoDB Community 8.0.17 sur un port local isolé et une base éphémère. |
| `npm test` dans `frontend-starter/` | 16 tests réussis dans 8 fichiers. |
| `npm run build` dans `frontend-starter/` | Compilation de production réussie. Sortie `dist/fichelio/`. |
| `npm run test:browser` dans `frontend-starter/` | 1 parcours complet réussi avec Chrome, l’API exécutée et les données de démonstration. |
| `node --check` sur les sources et tests JavaScript de l’API | Contrôle de syntaxe réussi. |
| `npm ci` dans deux dossiers temporaires avec les manifestes du rendu | Installations réussies pour les deux parties. |

Le scénario Chrome couvre la création de comptes, la recherche publique, le téléchargement, l’invitation, le partage, la révocation, la perte d’accès par requête directe, la modification, la suppression, le profil et le retour à la connexion avec un jeton invalide. L’expiration d’un jeton signé est vérifiée par le test d’intégration. Les captures dans [evidence/](evidence/) proviennent du parcours réel avec des données fictives.

Le compte GitHub `Estugua-03` a été vérifié avant de relier le projet à son nouveau dépôt public. Les branches `main` et `dev` sont prévues pour la relecture et le développement. Le tag de rendu attend la validation explicite de l’étudiant. [Dépôt public Fichélio](https://github.com/Estugua-03/fichelio)

## Difficultés et limites

L’environnement initial ne fournissait pas de serveur MongoDB actif. Un binaire officiel a été utilisé avec un dossier temporaire dédié sur le port 27029. La résolution des fichiers par esbuild a échoué la première fois sous le compte restreint Windows. Le build et les tests Angular ont réussi avec les droits nécessaires. La revue Chrome a aussi conduit à corriger le libellé du filtre de type et le titre mobile.

Les interactions ont été vérifiées dans Chrome avec des profils isolés et des tailles simulées. Safari, Firefox, un téléphone physique, un lecteur d’écran et Atlas n’ont pas été vérifiés. Les signatures de fichiers contrôlent le format et la taille. L’application universitaire ne comprend pas d’analyse antivirus. Une copie déjà téléchargée reste chez son destinataire.

## Usage de l’IA

L’assistant a comparé le sujet avec le prototype, formulé le plan, écrit et révisé le code et la documentation, généré les documents fictifs et conduit les tests. La revue a porté sur les résultats des commandes, les retours API et les captures Chrome. Les décisions issues des vérifications comprennent le lien du partage à une amitié, la reprise des suppressions, le traitement des conflits d’invitations et le comportement du menu mobile. Le guide de démonstration donne à l’étudiant un parcours et des questions pour expliquer ces décisions à l’oral.
