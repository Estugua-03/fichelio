# Contrat HTTP de Fichélio

Toutes les routes sont sous `/api`. Les routes protégées exigent `Authorization: Bearer <JWT>`. Les routes publiques acceptent un JWT facultatif. Un JWT fourni et invalide est refusé. Les réponses API appliquent `Cache-Control: private, no-store`.

| Méthode et route | Accès | Données et résultat |
| --- | --- | --- |
| GET `/health` | Public | `{ status: "ok" }`. Ajoute `demo: true` quand le mode de démonstration est actif. |
| POST `/auth/register` | Public | `{name,email,password}` → 201 `{ token, user }` |
| POST `/auth/login` | Public | `{email,password}` → 200 `{ token, user }` |
| GET / PUT `/users/me` | Connecté | PUT reçoit `{name}`. Retourne le profil personnel avec e-mail. |
| GET `/resources` | Public | `q,subject,kind,sort=recent\|ancien,page,limit` → `Page<Resource>`. |
| GET `/resources/mine` | Connecté | `page,limit` → ressources personnelles. |
| GET `/resources/shared` | Connecté | `page,limit` → partages privés reçus et disponibles. |
| POST `/resources` | Connecté | Multipart avec `file,title,description,subject,kind,keywords,visibility` → 201 Resource. `keywords` séparés par des virgules. |
| GET `/resources/:id` | Selon visibilité | → Resource |
| GET `/resources/:id/file` | Selon visibilité | Pièce jointe. `preview=1` demande une réponse en ligne pour PDF/images. |
| PUT `/resources/:id` | Propriétaire | Champs du formulaire en JSON, `keywords` est une liste → Resource. |
| DELETE `/resources/:id` | Propriétaire | 204 |
| GET `/people` | Connecté | `q,page,limit`. Chaque entrée contient `id,name,relationship`. |
| GET `/friends` | Connecté | `view=accepted\|sent\|received,page,limit` → `Page<{id,person,createdAt}>`. |
| POST `/friends` | Connecté | `{userId}` → 201 `{id}`. Les doublons et les invitations croisées retournent 409. |
| PATCH `/friends/:id` | Participant autorisé | `{action:"accept"\|"decline"\|"cancel"\|"remove"}` → 204. Le destinataire accepte/refuse et l'expéditeur annule. Les deux amis peuvent retirer la relation. |
| GET `/resources/:id/shares` | Propriétaire | Liste `{person,grantedAt}`. |
| PUT / DELETE `/resources/:id/shares/:userId` | Propriétaire | Attribue (ressource privée et amitié active) ou révoque un accès → 204. |
| GET `/activity` | Connecté | `page,limit` → `Page<{id,owner,title,kind,at}>`, avec `kind=publication\|share`. |

`Page<T>` contient `items,page,limit,total,pages` (9 entrées par défaut, 30 maximum). Une personne publique contient seulement `id,name`. Le profil personnel ajoute `email,createdAt`. Une ressource expose `id,owner,own,title,description,subject,kind,keywords,visibility,originalName,mimeType,size,preview,createdAt,updatedAt`, et éventuellement `publishedAt,sharedAt`. Les identifiants sont des chaînes ObjectId. Les dates suivent ISO 8601.

Les erreurs renvoient `{message}`. 400 signifie données invalides, 401 session ou identifiants invalides, 403 partage interdit, 404 adresse inconnue ou ressource inaccessible, 409 conflit, 413 envoi volumineux et 415 format invalide ou incompatible avec l'aperçu. 500 indique une erreur interne. La recherche est accentuellement insensible et traite les caractères spéciaux comme du texte. Les types binaires sont déterminés par le serveur.
