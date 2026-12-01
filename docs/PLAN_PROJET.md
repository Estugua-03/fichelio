# Plan Fichélio

## 1. Audit et périmètre

Le sujet TP4 propose de partir des utilisateurs et fichiers du prototype, puis de choisir un projet. Pour le partage, il suggère les fichiers publics, la recherche, les nouveautés, les amis, l'activité et la révocation. Il demande une conception par étapes, des tests unitaires et un rapport. Fichélio retient un espace documentaire pour étudiants. Les matières, types, droits par bénéficiaire, filtres, formats, scénarios d'intégration et critères ergonomiques relèvent des choix de produit.

Le tag annoté local `version-finale` (objet `27c7adb`, commit `686e977`) fournit Angular standalone, Express, Mongoose, JWT, bcrypt, comptes/profil, upload sur disque, pagination et tests. La modification non commitée d'angular.json est restée dans le dépôt d'origine. Le dépôt de travail est un clone séparé sans destination de publication. Les auteurs observés sont micbuffa (base enseignante) et Estugua-03 (TP). Aucune licence n'a été trouvée dans le tag ni l'historique examiné. Avant une publication de l'historique, obtenir la permission pour le code enseignant et les documents et médias hérités. Le nom a fait l'objet d'une première recherche signalée par l'étudiant.

Node, npm et Chrome sont installés. Les dépendances du prototype sont disponibles localement. Le MongoDB local ne répondait pas sur 27017 lors de l'audit. GitHub n'était pas joignable depuis le terminal et le connecteur est désactivé. Le PDF enseignant a été lu.

## 2. Interfaces

Accueil public avec proposition de valeur et ressources récentes. Explorer reste public et conserve ses filtres dans l'URL. Une navigation latérale et un menu mobile donnent accès à l'accueil connecté, à la bibliothèque personnelle, aux partages reçus, aux amis et au profil. La fiche document sert de point d'entrée au téléchargement, à l'aperçu et à la gestion. Les formulaires guident la saisie et conservent leurs valeurs en cas d'erreur. L'identité s'appuie sur le bleu encre, le turquoise, un fond crème et un symbole de fiches reliées.

## 3. Données et droits

MongoDB sert la base dédiée `fichelio`. Un utilisateur a un nom public et des données de compte privées. Une ressource porte les champs de classement, les métadonnées et les partages. Une relation représente une paire d'utilisateurs unique. Son identifiant change à chaque nouvelle amitié. Un partage est valable uniquement tant que cette relation précise est acceptée. Une ressource publique est accessible en anonyme. Une ressource privée nécessite la propriété ou un partage valide. Les modifications restent réservées au propriétaire. Les fichiers restent dans un dossier non statique et les réponses sont vérifiées par l'API. Les types binaires sont déterminés par le serveur. L'activité est calculée à partir des ressources et relations actuelles.

## 4. Étapes et critères

| Étape | Critère de réussite |
| --- | --- |
| 1. Audit et préparation | Base vérifiée, dépôt séparé, plan consigné et commandes identifiées. |
| 2. Identité, navigation et ressources | Dépôt, édition et suppression authentifiés, progression, validation, pagination. |
| 3. Exploration et consultation | Recherche et filtres serveur, URL partageable, fiche, aperçu et téléchargement contrôlés. |
| 4. Relations | Transition atomique de l'invitation, actions de recherche et de gestion, aucune adresse e-mail exposée. |
| 5. Partages et activité | Accès lié à l'amitié, révocation, disparition de l'activité inaccessible, tests de routes. |
| 6. Rendu | Tests, build, vérifications visuelles quand disponibles, contrat, rapport, scénario de démo et préparation Git. |

L'API et les contrats sont posés avant les écrans qui en dépendent. Les résultats observés sont consignés dans [le rapport](../REPORT.md).

## 5. Bilan du rendu

MongoDB a été lancé sur une instance isolée et les parcours ont été rejoués dans Chrome sur des données fictives. L'étudiant a confirmé la publication sur son compte. Le dépôt GitHub dédié, créé pendant le travail, est public et distinct du prototype. Le développement se poursuit sur `dev` et `main` contient la version à relire. Le tag de rendu attend la validation explicite de l'étudiant. [Dépôt Fichélio](https://github.com/Estugua-03/fichelio)
