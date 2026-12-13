// Recopie le texte des CGV affichées dans l'application vers la fonction « valider-cgv »,
// pour que l'exemplaire envoyé au client contienne le texte complet.
// À relancer après toute modification de CgvPage.jsx : node scripts/generer-cgv-texte.mjs
import { writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { default: CgvPage } = await vite.ssrLoadModule('/src/pages/CgvPage.jsx');
const html = renderToStaticMarkup(createElement(CgvPage));
await vite.close();

const net = (t) =>
  t.replace(/<\/(p|li|h3)>/g, '\n').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '')
    .replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();

const articles = [...html.matchAll(/<section id="cgv-(?!signature|renonciation)[^"]*" class="cgv-article">(.*?)<\/section>/gs)];
if (articles.length < 10) throw new Error(`Seulement ${articles.length} articles trouvés`);
const texte = articles.map((m) => net(m[1])).join('\n\n');
writeFileSync(
  new URL('../supabase/functions/valider-cgv/cgv.ts', import.meta.url),
  `// Fichier généré par scripts/generer-cgv-texte.mjs : ne pas modifier à la main.\nexport const CGV = ${JSON.stringify(texte)};\n`,
);
console.log(`${articles.length} articles, ${texte.length} caractères`);
