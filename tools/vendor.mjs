// Regenerates vendor/ from npm packages. Only needed when upgrading them.
import { build } from 'esbuild';
import { feature } from 'topojson-client';
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';

// three.js ships ES modules only, which browsers refuse on file://.
// Wrap the parts we use in a classic script that sets window.THREE.
await build({
  stdin: {
    contents: `export { AdditiveBlending, BufferGeometry, CanvasTexture, CapsuleGeometry, CylinderGeometry,
      Float32BufferAttribute, Group, InstancedMesh, LineBasicMaterial, LineLoop, Matrix4, Mesh, MeshBasicMaterial,
      PerspectiveCamera, Plane, Points, PointsMaterial, Raycaster, Scene, ShaderMaterial, SphereGeometry, Sprite,
      SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer } from 'three';`,
    resolveDir: process.cwd(),
  },
  bundle: true, minify: true, format: 'iife', globalName: 'THREE', legalComments: 'inline',
  outfile: 'vendor/three.global.js',
});

// Land outlines as plain [lon, lat] rings.
const topo = JSON.parse(readFileSync('node_modules/world-atlas/land-110m.json'));
const rings = feature(topo, topo.objects.land).features
  .flatMap(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates))
  .flat()
  .map(r => r.map(p => p.map(v => Math.round(v * 10) / 10)));
writeFileSync('vendor/land.js', `// Natural Earth 1:110m land (public domain), via world-atlas\nwindow.LAND = ${JSON.stringify(rings)};\n`);

copyFileSync('node_modules/@fontsource-variable/baloo-2/files/baloo-2-latin-wght-normal.woff2', 'vendor/baloo-2.woff2');
copyFileSync('node_modules/@fontsource-variable/baloo-2/LICENSE', 'vendor/baloo-2.LICENSE.txt');
copyFileSync('node_modules/three/LICENSE', 'vendor/three.LICENSE.txt');
