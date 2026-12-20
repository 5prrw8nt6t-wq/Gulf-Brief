// Regenerates site/vendor/ from node_modules.
// The globe library and the country outlines are committed to the repository on
// purpose: the published page loads nothing from a third-party CDN at runtime, so
// the brief cannot be broken, tracked or silently changed by someone else's server.
// Run this only when bumping globe.gl or the atlas.
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const round = (c) => Array.isArray(c[0]) ? c.map(round)
  : [Math.round(c[0] * 100) / 100, Math.round(c[1] * 100) / 100];

await fs.mkdir('site/vendor', { recursive: true });
await fs.copyFile('node_modules/globe.gl/dist/globe.gl.min.js', 'site/vendor/globe.gl.min.js');

const topo = require('world-atlas/countries-110m.json');
const { feature } = require('topojson-client');
const fc = feature(topo, topo.objects.countries);
for (const f of fc.features) {
  f.geometry.coordinates = round(f.geometry.coordinates);
  delete f.id;
  f.properties = { name: f.properties.name };
}
await fs.writeFile('site/vendor/countries-110m.geo.json', JSON.stringify(fc));
console.log(`[vendor] globe.gl ${require('globe.gl/package.json').version} + ${fc.features.length} country outlines`);
