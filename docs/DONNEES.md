# Données et droits d’accès

| Collection | Données | Index qui servent les chemins usuels |
| --- | --- | --- |
| `users` | Nom public, nom normalisé, adresse e-mail et hash bcrypt. Les e-mails et les hash restent côté compte. | Unicité de l’e-mail normalisé. |
| `resources` | Propriétaire, classement, description, mots-clés, visibilité, dates, métadonnées du fichier et liste des partages. Les partages stockent utilisateur, amitié et date d’attribution. | Visibilité/date de publication, visibilité/matière/type, propriétaire/date et clés d’accès imbriquées. |
| `friendships` | Paire d’identifiants triée, expéditeur, destinataire, statut en attente ou accepté et dates. | Clé de paire unique. Index de liste par expéditeur ou destinataire et statut. |

La base `fichelio` est indépendante de Guitar Practice Cloud. Les collections de pistes audio ne sont pas migrées. Le nom de la base est fixé par le serveur. Le mode de démonstration et les tests d’intégration disposent chacun de leur propre stockage.

## Recherche et activité

L’API normalise les accents et la casse, puis traite les caractères spéciaux comme du texte. Le texte de recherche des documents rassemble le titre, la description et les mots-clés. Les requêtes d’exploration ne sélectionnent que les documents publics. `publishedAt` indique le début de la période publique actuelle. Le tri est stable grâce à l’identifiant en second critère.

Le fil relit les publications toujours publiques des amis actuels et les partages privés encore valides. Une publication récente peut précéder le début de l’amitié. L’activité est datée à partir de la publication ou de l’attribution d’accès. Une agrégation calcule la page et son compteur sur les entrées visibles.

## Amitié et partages

- Une paire ne peut avoir qu’une relation active ou en attente. L’invitation en double ou croisée reçoit `409`. Le destinataire répond à l’invitation existante. Une auto-invitation reçoit `400`. Deux amis reçoivent `409` s’ils tentent de s’inviter de nouveau.
- Un partage privé lie le bénéficiaire à l’identifiant de l’amitié. Dès que la relation disparaît, cet accès est exclu des fiches, fichiers, listes et activités. Le retrait nettoie aussi les partages dans les deux sens. Une nouvelle invitation crée un autre identifiant MongoDB.
- Une transition de visibilité efface les partages et change la révision de visibilité dans la même mise à jour MongoDB. L’attribution vérifie cette révision. Une attribution concurrente avec un changement de visibilité ne réactive pas un ancien partage.
- JWT signé en HS256, réservé à cette API, d’une durée de deux heures. Le navigateur le supprime sur déconnexion ou réponse 401 de l’API pour la session en cours. Un jeton copié reste valable jusqu’à son expiration. Les données publiques d’un étudiant contiennent uniquement son identifiant et son nom. Les routes de ressource renvoient 404 pour une ressource absente ou inaccessible.

## Stockage et reprise

Multer écrit dans un dossier non statique sous un UUID sans extension. Le serveur vérifie et normalise le nom d’origine, applique la limite de taille et détecte le format indépendamment du MIME annoncé. Office est contrôlé à partir de son répertoire ZIP et du manifeste. L’API ne décompresse pas la totalité de ces fichiers. Les PDF et les images sont reconnus par signature et la compatibilité effective de l’aperçu dépend du navigateur.

En cas d’échec avant écriture MongoDB, le fichier est retiré. En cas d’écriture ambiguë, l’API vérifie la présence de la métadonnée avant de retirer les octets. Si la vérification MongoDB est indisponible, elle conserve le fichier et journalise l’incident. En cas de suppression, MongoDB marque d’abord la ressource comme indisponible, puis le serveur retire le fichier et la métadonnée. Un nouvel essai peut reprendre une suppression partielle. Au démarrage, le serveur reprend ces suppressions et retire les partages dont l’amitié a disparu.

Le cache HTTP des réponses API est désactivé avec `private, no-store`. Angular affiche les aperçus à partir d’un Blob et révoque les URL temporaires après usage. Une demande déjà en cours ou une copie téléchargée peut conserver les octets obtenus avant la révocation.
