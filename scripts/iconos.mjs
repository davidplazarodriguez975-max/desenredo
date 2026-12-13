// Genera el icono SVG, los PNG que necesita iOS/manifest y las pantallas de arranque.
// Uso: npm run iconos
import sharp from 'sharp';
import { mkdir, writeFile, readFile } from 'node:fs/promises';

const src = await readFile(new URL('../src/logo-trazo.ts', import.meta.url), 'utf8');
const TRAZO = src.match(/TRAZO = '([^']+)'/)[1];

const dibujo = (escala = 1) => `
  <g transform="translate(256 256) scale(${escala}) translate(-256 -256)">
    <path d="${TRAZO}" fill="none" stroke="url(#hilo)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="398" cy="256" r="78" fill="url(#halo)"/>
    <circle cx="398" cy="256" r="32" fill="#FF8A5B"/>
  </g>`;
const defs = `<defs>
    <linearGradient id="hilo" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="370" y2="0">
      <stop offset="0" stop-color="#A39DAE"/><stop offset="0.6" stop-color="#CFC9D6"/><stop offset="1" stop-color="#F2EFF5"/>
    </linearGradient>
    <radialGradient id="halo">
      <stop offset="0" stop-color="#FF8A5B" stop-opacity="0.45"/><stop offset="1" stop-color="#FF8A5B" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
const svg = (escala = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  ${defs}
  <rect width="512" height="512" fill="#121016"/>${dibujo(escala)}
</svg>`;

await mkdir('public/splash', { recursive: true });
await writeFile('public/icono.svg', svg(1));
const png = (s, size, out) => sharp(Buffer.from(s)).resize(size, size).png({ compressionLevel: 9 }).toFile(out);
await png(svg(1), 180, 'public/apple-touch-icon.png');
await png(svg(1), 192, 'public/icon-192.png');
await png(svg(1), 512, 'public/icon-512.png');
await png(svg(0.76), 512, 'public/icon-maskable-512.png');
await png(svg(1), 32, 'public/favicon-32.png');

// Pantallas de arranque de iOS (ancho x alto en puntos, densidad)
export const PANTALLAS = [
  [440, 956, 3], [402, 874, 3], [420, 912, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3],
  [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [375, 667, 2],
];
const links = [];
for (const [w, h, r] of PANTALLAS) {
  const W = w * r, H = h * r, lado = Math.round(W * 0.42);
  const icono = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}${dibujo(1)}</svg>`)).resize(lado, lado).png().toBuffer();
  const nombre = `splash/arranque-${W}x${H}.png`;
  await sharp({ create: { width: W, height: H, channels: 3, background: '#121016' } })
    .composite([{ input: icono, left: Math.round((W - lado) / 2), top: Math.round((H - lado) / 2) }])
    .png({ compressionLevel: 9 }).toFile(`public/${nombre}`);
  links.push(`<link rel="apple-touch-startup-image" href="%BASE_URL%${nombre}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)">`);
}
await writeFile('scripts/splash-links.html', links.join('\n    ') + '\n');
console.log('Iconos y pantallas de arranque generados.');
