import { build } from 'esbuild'; import { writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const require = createRequire('/home/claude/arac/'); const { chromium } = require('playwright-core');
const [, , set, out, sp, dist, vs] = process.argv;
const js = (await build({ entryPoints: ['cizim/deneme/bak.js'], bundle: true, format: 'iife', write: false, loader: { '.webp': 'dataurl' } })).outputFiles[0].text;
writeFileSync('/tmp/bak.html', `<body><script>${js.replaceAll('</script', '<\\/script')}</script>`);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1800, height: 1200 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await p.goto('file:///tmp/bak.html'); await p.evaluate(([s, v, a, d]) => window.go(s, v, a, d), [set, JSON.parse(vs), +sp, +dist]); await p.screenshot({ path: out }); await b.close();
