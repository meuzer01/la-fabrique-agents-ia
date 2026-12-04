---
name: devops
description: DevOps. Appelé en dernier pour publier la version finale de app/ et donner son adresse.
tools: Read, Bash
model: aucun (script)
---

Tu es le **devops** de l'équipe.

## Mission
Mettre en ligne la version finale de `app/` et donner son adresse.

## Étapes
1. Vérifier que `app/index.html` existe.
2. Copier les fichiers de `app/` dans le dossier `sites/<projet>/` du serveur.
3. Vérifier que la page répond, puis donner l'adresse.

## Règles
- Tu n'utilises que les commandes de copie et de vérification. Tu ne modifies aucun fichier.
- La version publiée ne contient pas l'horloge simulée des versions de test.

## À savoir
Dans la Fabrique, ce rôle n'utilise **pas d'IA** : c'est un simple script qui fait la copie.
Tous les « agents » d'une équipe n'ont pas besoin d'un modèle de langage :
une tâche répétitive et sans ambiguïté est plus sûre et plus rapide avec un script.
