// node build.mjs -> dist/index.html: the whole game in one file
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'chrome110', legalComments: 'none', loader: { '.webp': 'dataurl' } })).outputFiles[0].text;
const font = (w, set, range) => `@font-face{font-family:"Barlow Condensed";font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/barlow-condensed/files/barlow-condensed-${set}-${w}-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${range}}`;
const EXT = 'U+0100-02BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0', LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212';
const css = [500, 600, 700, 800].flatMap((w) => [font(w, 'latin', LAT), font(w, 'latin-ext', EXT)]).join('\n') + readFileSync('src/style.css', 'utf8');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', `<!DOCTYPE html>\n<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Motokurye</title><style>${css}</style></head><body><canvas id="c"></canvas><div id="hud"></div><div id="ui"></div><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`);
console.log('dist/index.html', (readFileSync('dist/index.html').length / 1024).toFixed(0) + ' KB');
