# Guitar Practice Cloud — TP1, TP2 et TP3

Application de gestion d'une bibliothèque audio réalisée en M1 MIAGE : création de compte,
profil utilisateur, import de morceaux, lecture et suppression de ses pistes.
Le frontend Angular communique avec l'API Express/Mongoose fournie pour les TP.

**Auteur :** [Estugua-03](https://github.com/Estugua-03) · **Contexte :** programmation web, Angular.

Le guide fourni par l'enseignant est conservé sans modification dans
[README_ENSEIGNANT.md](README_ENSEIGNANT.md). Le présent README décrit le travail réalisé.

## Fonctionnalités

| TP | Fonctionnalités réalisées |
|---|---|
| **TP1 — Comptes et profil** | Inscription, connexion, déconnexion, formulaires validés, chargement et modification du profil, retour au login sur un `401` protégé. |
| **TP2 — Bibliothèque audio** | Pagination serveur, import multipart, validation MIME/taille, cards responsives, lecture authentifiée par Blob/ObjectURL et nettoyage des URLs. |
| **TP3 — Fiabilisation** | Suppression avec confirmation et SnackBar, rafraîchissement de la liste, progression d'upload, blocage des doubles envois et tests frontend isolés. |

Formats acceptés : **MP3, WAV, OGG et M4A**, avec un type MIME reconnu et une limite de **25 × 1024² octets** par fichier.
Le backend et le contrat HTTP fournis ont été conservés pour ces missions.

## Aperçu de l'application

<details>
<summary>Afficher la bibliothèque et le lecteur audio</summary>

<img src="evidence/tp2/player.png" alt="Bibliothèque paginée avec formulaire d'import et lecteur audio du morceau courant" width="720">

Capture réelle du TP2, le 2 octobre 2026. Les actions de suppression et la progression ajoutées au TP3 sont visibles dans [les preuves TP3](evidence/tp3/).
</details>

## Installer et lancer

### Prérequis

- **Node.js 24, à partir de 24.15.0**, et npm ; environnement utilisé : Node **24.21.0**, npm **11.19.0**.
- Git et un navigateur récent.
- Une base **MongoDB Atlas** configurée : utilisateur de base et adresse IP autorisée, selon [ATLAS_SETUP.md](ATLAS_SETUP.md).
- Sous PowerShell, utiliser `npm.cmd` à la place de `npm` si l'exécution de `npm.ps1` est bloquée.

Cloner le dépôt et se placer à sa racine :

```bash
git clone https://github.com/Estugua-03/AngularM1_Miage_2026_2027_TP123.git
cd AngularM1_Miage_2026_2027_TP123
```

### 1. Backend — premier terminal

```bash
cd backend
npm ci
```

Au premier lancement, créer `backend/.env` en copiant [backend/.env.example](backend/.env.example),
sans écraser un éventuel fichier local existant, puis renseigner :

| Variable | Valeur à configurer localement |
|---|---|
| `MONGODB_URI` | URI de votre base Atlas, avec son nom de base et vos identifiants. |
| `JWT_SECRET` | Secret local long et aléatoire, réservé au backend. |
| `PORT` | `3000` par défaut. |

Ce fichier reste local : aucune URI privée, aucun secret ni JWT ne doit être partagé ou ajouté à Git.

Depuis le même terminal, démarrer l'API :

```bash
npm start
```

Vérifier [http://localhost:3000/api/health](http://localhost:3000/api/health) : réponse attendue `{"status":"ok"}`.
Le démarrage de `server.js` attend la connexion MongoDB ; vérifier aussi les collections dans Atlas.

### 2. Frontend — second terminal, depuis la racine du dépôt

```bash
cd frontend-starter
npm ci
npm start
```

Ouvrir [http://localhost:4200](http://localhost:4200).
Le [proxy Angular](frontend-starter/proxy.conf.json) redirige `/api` vers `http://localhost:3000` ;
adapter sa cible si le port backend est changé.

**Compte de démonstration local fourni :** `demo@example.com` / `Demo1234!`.
Il est créé par le backend s'il n'existe pas encore. Une nouvelle inscription est également possible.
Deux MP3 de test sont disponibles dans [fichiers-audio-de-test/](frontend-starter/fichiers-audio-de-test/).

## Tests et build

Ces commandes s'exécutent indépendamment, depuis les dossiers indiqués.
Les tests frontend utilisent des réponses HTTP simulées ; les deux tests backend existants portent sur la santé de l'API et les schémas.
**Aucun backend applicatif démarré ni MongoDB ne sont nécessaires pour ces tests.**

| Dossier | Commande | Résultat vérifié le 7 novembre 2026 |
|---|---|---|
| `frontend-starter/` | `npm test` | 22 tests réussis dans 5 fichiers — [sortie](evidence/readme-review/frontend-tests.txt). |
| `frontend-starter/` | `npm run build` | Build réussi — [sortie](evidence/readme-review/frontend-build.txt). |
| `backend/` | `npm test` | 2 tests réussis — [sortie](evidence/readme-review/backend-tests.txt). |

Les tests vérifient notamment les méthodes/URLs HTTP, paramètres de pagination, headers d'authentification,
multipart, erreurs, suppression, progression et révocation des ObjectURLs.

Des [scénarios Playwright](frontend-starter/browser-tests/) complètent ces tests avec Chrome et l'API réelle.
Ils nécessitent les deux serveurs, MongoDB, Chrome et la préparation des données décrite dans
[le guide de vérification](docs/VERIFICATIONS_MANUELLES.md). Certaines étapes dépendent de pistes créées dans les TP précédents.
Les preuves navigateur conservées datent du **2 octobre 2026** ; ces scénarios n'ont pas été rejoués pour la mise à jour du README.

## Architecture et organisation

```text
Composant Angular → Service Angular → HttpClient → API Express → Mongoose → MongoDB
```

Angular utilise des composants standalone, `inject()`, des Reactive Forms, des Signals et `@if`/`@for`/`@empty`.
L'intercepteur ajoute le JWT aux routes privées de l'API ; le backend vérifie l'identité et la propriété des pistes.
MongoDB stocke les utilisateurs et métadonnées. Les octets audio restent sur le disque du serveur.
La lecture récupère un Blob authentifié, crée une ObjectURL locale puis la révoque au remplacement ou à la sortie de la page.

| Emplacement | Contenu |
|---|---|
| [frontend-starter/](frontend-starter/) | Pages, services, modèles, guard/intercepteur, tests Angular et scénarios navigateur. |
| [backend/](backend/) | API Express, modèles Mongoose, réception/lecture des fichiers et tests fournis. |
| [docs/](docs/) | Schémas des flux, checklist, vérifications manuelles et préparation de l'oral. |
| [evidence/](evidence/) | Sorties de commandes, captures de l'application et relevés HTTP expurgés. |

## Branches du rendu

| Branche | Rôle |
|---|---|
| `original` | Version enseignant intacte, commit `3d1080c`. |
| `TP1` | Snapshot du TP1, commit `290b686`. |
| `TP1+2` | Snapshot des TP1 et TP2, commit `056e374`. |
| `TP1+2+3` | Snapshot des trois TP, commit `1f91eb3`. |
| `main` | Branche de rendu des trois TP et de leur documentation. |
| `AllTP+Readme` | Branche de préparation de cette nouvelle présentation du dépôt. |

## Documents et vérifications restantes

- [Rapport d'usage de l'IA](RAPPORT_IA_MODELE.md) : prompts, fichiers modifiés, erreurs, vérifications et preuves.
- [Checklist des exigences](docs/CHECKLIST_TP.md) et [contrat HTTP](API_CONTRACT.md).
- Flux détaillés : [connexion et profil](docs/FLUX_LOGIN.md), [bibliothèque et audio](docs/FLUX_AUDIO.md), [suppression et progression](docs/FLUX_TP3.md).
- Sujets : [TP1](SUJET_ETUDIANT_TP1.md), [TP2](SUJET_ETUDIANT_TP2.md), [TP3](SUJET_ETUDIANT_TP3.md).
- [Guide enseignant conservé](README_ENSEIGNANT.md), [conseils sur l'usage de l'IA](CONSEILS_POUR_UTIISER_ASSISTANT_AI.md) et [questions d'oral](docs/ORAL_TP.md).

Les captures Network présentes sont des relevés de requêtes réelles collectés par Playwright.
L'expiration naturelle après deux heures, l'inspection Atlas, les essais de fichiers réels WAV/OGG/M4A
et d'éventuelles captures DevTools restent à reproduire personnellement selon [le guide manuel](docs/VERIFICATIONS_MANUELLES.md).
La restitution personnelle du rapport doit être complétée par les étudiants.
