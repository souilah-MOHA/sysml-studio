# SysML Studio

Décris ton système : les cinq diagrammes SysML se créent. **[Ouvrir l'application](https://souilah-moha.github.io/sysml-studio/)**

*Free SysML diagram app. Describe a system, answer five questions or connect an AI. English interface included.*

## Comment ça marche

Tu décris le système une seule fois. Chaque question donne un diagramme :

| Question | Diagramme |
|---|---|
| Qui l'utilise ? | Cas d'utilisation (uc) |
| Que doit-il faire ? | Exigences (req) |
| De quoi est-il fait ? | Définition de blocs (bdd) |
| Qu'est-ce qui circule ? | Blocs internes (ibd), avec énergie, information et matière |
| Comment il réagit ? | États (stm) |

Un composant renommé change dans tous les diagrammes. La liste **À vérifier** signale les oublis, par exemple une exigence sans composant.

## Avec une IA

Écris « Ajoute un capteur de pluie relié à la carte » : le système change, et tu peux annuler.

- **OpenRouter** : tu te connectes sur leur site, sans copier de clé. Les modèles gratuits ont une limite par jour.
- **Gemini** : tu colles ta propre clé.
- **Sans connexion** : l'application prépare la demande pour Claude, ChatGPT ou Gemini, puis tu colles la réponse.

La clé reste dans ton navigateur. Relis toujours le résultat : une IA peut se tromper.

## Autres fonctions

- Déplacer les blocs à la souris ou au doigt, zoomer, annuler
- Exporter en PNG, SVG, ou les cinq diagrammes en PDF
- Installer l'application et l'utiliser sans Internet (sauf l'IA)

## Limites

- Ce n'est pas un outil SysML complet : pas de diagramme de séquence, d'activité ni paramétrique. Pour cela, voir [Gaphor](https://github.com/gaphor/gaphor) (libre).
- Les fichiers de la première version ne s'ouvrent pas ici.

## Fichiers

`moteur.js` : le modèle et le dessin. `ia.js` : la connexion à l'IA. `app.js` : l'interface. Aucune bibliothèque.

Le code a été entièrement réécrit pour cette version (décembre 2026). Licence MIT. Police Archivo : licence OFL (`LICENCE-archivo.txt`).

## Auteur

Mohammed Souilah, étudiant en CPGE TSI à Oujda (Maroc). Projet réalisé avec l'aide de Claude (IA).
