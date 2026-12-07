[BLOQUANT] index.html:17 | `role="button"` et `tabindex="0"` ne suffisent pas : le `<div>` reçoit bien le focus, mais les touches Entrée et Espace ne déclenchent rien. Ce n'est toujours pas un vrai bouton | Remplacer le `<div>` par `<button type="button" id="btn-reset" class="bouton-reset">Réinitialiser</button>` : le clavier fonctionne alors sans rien ajouter
VERDICT: KO
