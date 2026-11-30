// Builds the web app into ./dist, ready for GitHub Pages (or any static host).
//   EXPO_BASE_URL=/money-planner node scripts/build-web.mjs
// EXPO_BASE_URL is the sub-folder the site is served from ("" when served from the domain root).
import { execSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const base = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');
execSync('npx expo export --platform web --clear', { stdio: 'inherit', env: { ...process.env, EXPO_BASE_URL: base } });

const indexPath = 'dist/index.html';
writeFileSync(indexPath, readFileSync(indexPath, 'utf8').replaceAll('%BASE_URL%', base));
// GitHub Pages serves 404.html for unknown paths, so deep links like /records still load the app.
copyFileSync(indexPath, 'dist/404.html');
// Stop GitHub Pages from ignoring folders that start with "_" (Expo puts bundles in /_expo).
writeFileSync('dist/.nojekyll', '');
console.log(`\nWeb build ready in ./dist (base path: "${base || '/'}")`);
