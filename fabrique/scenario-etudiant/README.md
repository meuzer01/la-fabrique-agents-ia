# Scénario de la version étudiant

La version étudiant de la Fabrique (`/etudiant/`) rejoue **toujours le même scénario**, écrit à la main :
aucun appel à l'IA, aucune publication sur le serveur pendant la lecture.

| Passage | Tests | Revue |
|---|---|---|
| v1 (création) | 5/7 : CA5 et CA6 échouent | KO : 2 problèmes bloquants (`<div>` cliquable, double démarrage) |
| v2 (correction n°1) | 7/7 | KO : le `<div role="button">` n'est toujours pas un vrai bouton |
| v3 (correction n°2) | 7/7 | OK (une remarque mineure) |

## Les fichiers

- `01-securite.md` … `11-arbitre.txt` : les réponses des agents, dans l'ordre où ils travaillent.
- `04-plan-v1.txt` : les 3 erreurs « secrètes » du développeur débutant (le bilan les révèle).
- `05-tests.js` : les tests du Test Engineer, **réellement exécutés** dans le navigateur à chaque lecture.
- `v1/`, `v2/`, `v3/` : le code de chaque version du développeur.

## Modifier le scénario

Après toute modification, reconstruisez les fichiers publiés dans `public/etudiant/scenario/` :

```bash
node outils/construire-scenario.mjs
```

Les numéros de ligne cités par les revues (`index.html:17`…) doivent correspondre au code de la version relue.
