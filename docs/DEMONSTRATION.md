# Démonstration du TP4

Démarrez l’API et Angular selon le [README](../README.md). Pour isoler la démonstration, activez `FICHELIO_DEMO=1` dans le fichier local `backend/.env` et redémarrez l’API. La route `/api/health` indique alors `demo: true`.

Utilisez deux profils de navigateur différents, ou des navigateurs différents, pour Alice et Bob. Ouvrez une fenêtre de navigation privée pour le visiteur. Utilisez un troisième profil pour Charlie. Inscrivez chaque compte avec une adresse fictive différente sous `example.test` et un mot de passe de démonstration local.

| Étape | Action et résultat attendu |
| --- | --- |
| 1 | Alice dépose [la fiche Angular](../demo/fiche-angular.pdf), dans « Développement web », en « Fiche de révision », avec le mot-clé `Angular` et la visibilité publique. |
| 2 | Comme visiteur, Bob ouvre Explorer, recherche `Angular`, filtre sur le type et retrouve la fiche. Il peut l’ouvrir, afficher l’aperçu et télécharger le PDF. L’URL conserve le mot-clé et le filtre au rechargement. |
| 3 | Bob s’inscrit. Alice le trouve dans Amis → Rechercher des étudiants, lui envoie une invitation, puis Bob l’accepte dans Reçues. L’adresse e-mail de Bob reste hors des résultats. |
| 4 | Alice dépose [l’annale MIAGE](../demo/annale-miage.pdf) en privé. Sur la fiche, elle coche Bob et choisit « Accorder l’accès ». |
| 5 | Bob voit l’annale dans « Partagés avec moi » et sur son fil d’activité. Charlie ouvre l’URL de la fiche copiée depuis le navigateur d’Alice et obtient « Ressource indisponible ». |
| 6 | Alice clique « Retirer l’accès » pour Bob. Après rechargement, l’annale disparaît de sa liste et de son activité. L’adresse de la fiche et la requête directe vers le fichier sont refusées. |
| 7 | Alice partage de nouveau avec Bob. Bob retire Alice de ses amis et confirme. L’accès disparaît. Ils peuvent redevenir amis sans rétablir cet accès. |
| 8 | Alice rend l’annale publique, vérifie la visibilité en navigation privée, puis la remet en privé. L’accès public cesse et les partages doivent être choisis à nouveau. |
| 9 | Alice supprime l’annale depuis « Mes ressources ». La fenêtre demande confirmation et la fiche devient indisponible. |

Dans l’onglet Réseau du navigateur, vérifiez les statuts de `GET /api/resources/:id` et `GET /api/resources/:id/file`. La fenêtre de Bob renvoie 200 pendant le partage et 404 après révocation si sa session est active. Une URL saisie directement dans la barre du navigateur est anonyme, car le Bearer est ajouté par Angular. Pour tester la session, rejouez le test d’intégration avec un JWT signé déjà expiré, ou remplacez la valeur `fichelio_token` par `session-de-test-invalide` dans le stockage local du **profil de démonstration**, puis ouvrez « Mon profil ». L’application revient à la connexion avec un message.

Pour vérifier l’interface, réduisez la fenêtre à 390 px, ouvrez le menu compact et naviguez au clavier. Vérifiez le lien « Aller au contenu », les filtres, le focus dans la confirmation et la lisibilité d’un titre long. Testez un document bureautique avec [le modèle DOCX](../demo/modele-cours.docx). Fichélio propose son téléchargement et indique qu’il s’ouvre dans une application compatible.

## Rejouer le scénario Chrome

L’API doit être en mode démonstration et Chrome installé. Dans `frontend-starter/`, lancez `npm run test:browser`. Si Angular écoute sur un autre port local, renseignez `FICHELIO_BROWSER_URL`. Pour régénérer les captures, définissez `FICHELIO_CAPTURES=1`. Le scénario crée des comptes fictifs suffixés et retire les ressources qu’il a créées quand il se termine. Pour des captures propres après un essai interrompu, utilisez une instance MongoDB de démonstration neuve.

## Questions pour l’oral

1. Comment une action dans un composant Angular devient-elle une écriture MongoDB ou une lecture sur disque ?
2. Pourquoi la vérification de visibilité se trouve-t-elle sur l’API même si Angular masque déjà certaines commandes ?
3. À quoi sert l’identifiant d’amitié dans un partage et que se passe-t-il quand Alice et Bob redeviennent amis ?
4. Comment as-tu vérifié qu’un fichier privé n’était plus accessible par son URL après révocation ?
5. Que fait le serveur s’il s’arrête après avoir marqué une ressource comme supprimée ?
