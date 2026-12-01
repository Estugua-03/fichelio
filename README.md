<img src="frontend-starter/public/logo-fichelio.svg" width="190" alt="Fichélio">

# Fichélio

Fichélio est une bibliothèque collaborative réalisée en Master 1 MIAGE pour le TP4 de programmation web. Les étudiants y trouvent des cours, des fiches et des annales. Ils peuvent aussi classer leurs propres fichiers et choisir les personnes avec qui les partager.

- **Explorer sans compte**. Recherchez les publications par titre, description ou mot-clé. Filtrez par matière et par type, puis partagez l’URL des résultats.
- **Organiser sa bibliothèque**. Déposez un fichier, suivez l’envoi, puis modifiez son classement et sa visibilité. Consultez les PDF et les images compatibles ou téléchargez le fichier.
- **Partager avec ses amis**. Envoyez et gérez les invitations, choisissez les bénéficiaires d’un document privé et retirez leurs accès à tout moment. L’accueil montre l’activité que votre compte peut consulter.

![Accueil de Fichélio sur ordinateur, avec les publications fictives de démonstration](evidence/accueil-ordinateur.png)

[Accueil mobile](evidence/accueil-mobile.png) · [Navigation mobile](evidence/menu-mobile.png) · [Exploration](evidence/explorer.png) · [Espace connecté](evidence/accueil-connecte.png) · [Partage privé](evidence/partage-prive.png)

## Lancer en local

Prévoyez **Node.js 24.15+**, npm et MongoDB. Le projet a été vérifié avec Node.js 24.21, npm 11.19 et MongoDB Community 8.0.17. Sous PowerShell, utilisez `npm.cmd` si la politique d’exécution bloque `npm.ps1`. [Installation de MongoDB Community sous Windows](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-windows-zip/)

Clonez le dépôt et ouvrez sa racine.

```sh
git clone https://github.com/Estugua-03/fichelio.git
cd fichelio
```

1. Dans un premier terminal, depuis la racine du projet, installez l’API.

   ```sh
   cd backend
   npm ci
   ```

   Créez `backend/.env` à partir de [l’exemple](backend/.env.example). Renseignez `MONGODB_URI` et générez une valeur privée pour `JWT_SECRET`, par exemple avec `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` dans votre terminal local. L’API utilise la base `fichelio` et le dossier `backend/data/uploads/`. Le mode `FICHELIO_DEMO=1` utilise `fichelio_demo` et `backend/data/demo-uploads/`. Si vous utilisez Atlas, donnez à l’utilisateur MongoDB accès aux bases que vous utilisez.

   ```sh
   npm start
   ```

   La route [de santé locale](http://127.0.0.1:3000/api/health) indique que l’API répond une fois MongoDB connecté.

2. Dans un second terminal, depuis la racine du projet, démarrez Angular.

   ```sh
   cd frontend-starter
   npm ci
   npm start
   ```

   Ouvrez [Fichélio en local](http://127.0.0.1:4200). Le proxy transmet `/api` à l’API sur le port 3000. Si vous changez le port de l’API, ajustez [le proxy](frontend-starter/proxy.conf.json). Créez un compte depuis l’application pour commencer.

## Tester et présenter

| Dossier | Commande | Préparation |
| --- | --- | --- |
| `backend/` | `npm test` | Tests unitaires Node.js sans MongoDB. |
| `backend/` | `npm run test:integration` | MongoDB accessible sur 27017 ou via `FICHELIO_TEST_MONGO_URI`. La suite crée et supprime sa propre base `fichelio_test_<id>`. |
| `frontend-starter/` | `npm test` | Tests unitaires Angular et HTTP simulé. |
| `frontend-starter/` | `npm run build` | Produit `dist/fichelio/`. |
| `frontend-starter/` | `npm run test:browser` | Chrome, Angular et API en mode `FICHELIO_DEMO=1`. |

Le [guide de démonstration](docs/DEMONSTRATION.md) décrit le parcours Alice, Bob et Charlie, et les vérifications manuelles. Les documents joints dans [demo/](demo/) sont fictifs. Le [rapport](REPORT.md) contient les résultats observés et les limites.

## Architecture et formats

Les composants Angular utilisent des Reactive Forms et des Signals. Les services appellent l’API Express via `HttpClient`. Le serveur contrôle les droits, valide les données et écrit les métadonnées via Mongoose. Les fichiers restent dans un dossier privé du serveur et passent par une route contrôlée à chaque téléchargement. Le [contrat HTTP](API_CONTRACT.md) décrit les routes et le [modèle de données](docs/DONNEES.md) explique les index et les règles de cohérence.

Chaque fichier peut peser jusqu’à **20 Mio**. PDF, PNG, JPEG et WebP disposent d’un aperçu. DOCX, XLSX et PPTX sont téléchargeables. Le navigateur vérifie la taille, l’extension et le nom dès la sélection. Le serveur vérifie en plus la signature du contenu ou la structure Office. Un appareil peut conserver une copie déjà téléchargée après révocation.

Cette version universitaire utilise une instance d’API par dossier de stockage. La recherche par sous-chaîne est adaptée à une bibliothèque de taille modeste. Le projet ne comporte pas de scanner antivirus, de messagerie, de groupes ou de notifications en temps réel.

## Branches et rendu

`dev` accueille les commits de développement. `main` contient la version de référence à relire. Le tag de rendu sera créé après validation par l’étudiant. [Dépôt public Fichélio](https://github.com/Estugua-03/fichelio)

## Attribution et licence

Le projet dérive du tag `version-finale` de Guitar Practice Cloud. L’historique conserve les contributions de **micbuffa** pour le prototype enseignant et d’**Estugua-03** pour les TP1 à TP3. Les sources et le matériel hérités gardent leurs conditions d’origine. La licence MIT couvre les éléments originaux explicitement listés dans [LICENSE](LICENSE). [Dépôt des TP1 à TP3](https://github.com/Estugua-03/AngularM1_Miage_2026_2027_TP123)

Le nom Fichélio a fait l’objet d’une première recherche exploratoire signalée par l’étudiant. Une recherche exhaustive de marques reste à faire si le projet dépasse le cadre du TP.
