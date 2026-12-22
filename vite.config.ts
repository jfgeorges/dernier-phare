import { defineConfig } from 'vite';

export default defineConfig({
  // Chemins relatifs : GitHub Pages sert le jeu dans un sous-dossier, pas à la racine du site.
  base: './',
});
