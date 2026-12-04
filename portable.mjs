import { readFile, writeFile } from 'node:fs/promises';

const dist = new URL('./dist/', import.meta.url);
let html = await readFile(new URL('index.html', dist), 'utf8');
const script = /<script type="module" crossorigin src="\.\/(assets\/[\w.-]+\.js)"><\/script>/;
const style = /<link rel="stylesheet" crossorigin href="\.\/(assets\/[\w.-]+\.css)">/;
const jsPath = html.match(script)?.[1];
const cssPath = html.match(style)?.[1];
if (!jsPath || !cssPath) throw new Error('Не найдены собранные JS и CSS');
const [js, css] = await Promise.all([jsPath, cssPath].map(path => readFile(new URL(path, dist), 'utf8')));
const license = await readFile(new URL('./LICENSE', import.meta.resolve('@fontsource-variable/montserrat')), 'utf8');
await writeFile(new URL('OFL-Montserrat.txt', dist), license);
html = html.replace(script, () => `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`);
html = html.replace(style, () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`);
html = html.replace('</head>', () => `<!-- Montserrat\n${license.replace(/--/g, '—')}\n-->\n  </head>`);
await Promise.all([
  writeFile(new URL('index.html', dist), html),
  writeFile(new URL('start-set.html', import.meta.url), html),
]);
