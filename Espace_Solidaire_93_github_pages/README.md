# Espace Solidaire 93 - site de démonstration

Version **statique** d'un site associatif, destinée à être présentée dans un portfolio et hébergée sur GitHub Pages.
Il ne s'agit pas du vrai site de l'association.

La version d'origine utilisait PHP + SQLite (espace d'administration, API). Pour GitHub Pages, ces parties ont été retirées :
les données sont lues depuis des fichiers JSON statiques.

## Contenu
| Dossier / fichier | Rôle |
|---|---|
| `*.html` | Pages (accueil, activités, évènements, galeries, partenaires) |
| `assets/` | CSS, JavaScript, images |
| `api/*.json` | Données : `events.json`, `news.json`, `albums.json`, `albums/<id>.json` |
| `uploads/albums/` | Photos des galeries |

## Modifier le contenu
- Évènements : éditer `api/events.json` (évènements fictifs d'exemple).
- Galeries : ajouter les photos dans `uploads/albums/<id>/` et mettre à jour `api/albums.json` et `api/albums/<id>.json`.

## Tester en local
```
python3 -m http.server 8000
```
puis ouvrir http://localhost:8000 (le `fetch` ne fonctionne pas en ouvrant les fichiers directement).

## Mise en ligne sur GitHub Pages
Dépôt GitHub > Settings > Pages > Source : branche `main`, dossier `/ (root)`.

## Remarques
- Polices (Google Fonts) et icônes (jsDelivr) sont chargées depuis internet.
- Traduction : `assets/js/traduction.js` (Google Traduction).
