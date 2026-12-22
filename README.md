# Dernier Phare

Un jeu de tir à vagues dans le navigateur : aux commandes d'un bateau-phare, repoussez les
créatures qui remontent des profondeurs. Écrit en TypeScript et Canvas 2D, sans framework ;
dessins et sons sont produits par le code.

## Jouer

| Action    | Clavier    | Tactile |
| --------- | ---------- | ------- |
| Se placer | ← →        | ◀ ▶     |
| Tirer     | Espace     | ●       |
| Pause     | P ou Échap | II      |

## Développer

```bash
npm install
npm run dev      # serveur local
npm test         # tests en continu
npm run check    # types, linter et formatage
npm run build    # version de production dans dist/
```

Les règles (`src/update.ts`, `src/collision.ts`) ne dépendent ni du rendu, ni du son, ni du
navigateur : ESLint le vérifie. Chaque envoi sur `main` est testé puis publié sur GitHub Pages.
