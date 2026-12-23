# SysML Studio

Créer des diagrammes SysML dans le navigateur, sans installation. **[Ouvrir l'application](https://souilah-moha.github.io/sysml-studio/)**

*Free in-browser SysML editor. Write a few lines, get a diagram. English interface available (EN button).*

## Le plus rapide : décrire son système

1. Clique sur **Décrire avec l'IA** et explique ton système avec tes mots.
2. Choisis Claude, ChatGPT ou Gemini. La demande complète est déjà copiée : colle-la.
3. Colle la réponse dans SysML Studio. Les quatre diagrammes se dessinent.

Avec ta propre clé Gemini, tout se fait en un clic. Relis toujours le résultat : une IA peut se tromper.

## Sans IA : écrire du texte

Bouton **Depuis du texte**, puis par exemple :

```
Télécommande -> Carte : ordre
Carte -> Moteur : tension
Moteur -> Vantail : couple
```

Le diagramme se place tout seul. Tu peux ensuite tout déplacer et modifier.

| Diagramme | Exemple de ligne |
|---|---|
| Cas d'utilisation | `Habitant -> Ouvrir le portail` |
| Exigences | `1.1 Rapidité : L'ouverture doit durer moins de 15 s.` |
| Définition de blocs (BDD) | `Portail : Carte, Moteur, Capteur` |
| Blocs internes (IBD) | `Carte -> Moteur : tension` |

## Autres fonctions

- Glisser-déposer, thèmes, alignement, annulation
- Export SVG et PNG, projet en `.json`
- Interface en français ou en anglais
- Le projet reste dans ton navigateur ; seule ta description est envoyée à l'IA que tu choisis

## Limites

L'application dessine quatre types de diagrammes. Elle ne vérifie pas toutes les règles de la norme. Pour un vrai modèle complet, voir [Gaphor](https://github.com/gaphor/gaphor) (libre). Elle est faite pour un écran d'ordinateur.

## Auteur

Mohammed Souilah, étudiant en CPGE TSI à Oujda (Maroc). Projet réalisé avec l'aide de Claude (IA).
