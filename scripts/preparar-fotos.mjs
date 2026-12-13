// Paso de privacidad ANTES de publicar (lo ejecuta «publicar.command»):
// convierte las fotos de contenido-david/fotos a JPG ligero SIN ubicación GPS
// y guarda las originales en la carpeta «originales-fotos» (que nunca se sube a internet).
// También comprueba que mensajes-david.json esté bien escrito.
import { readdir, readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { fotoLimpia, leerMensajes } from './contenido.mjs';

const DIR = 'public/contenido-david/fotos';
const GUARDADAS = 'originales-fotos';
const FOTOS = /\.(jpe?g|png|heic|heif|webp)$/i;

let cambiadas = 0;
const archivos = existsSync(DIR) ? await readdir(DIR) : [];
for (const f of archivos.filter((x) => FOTOS.test(x) && !x.startsWith('.'))) {
  const ruta = path.join(DIR, f);
  const buf = await readFile(ruta);
  let limpia = false;
  if (/\.jpe?g$/i.test(f)) {
    const m = await sharp(buf).metadata();
    limpia = !m.exif && !m.xmp && !m.iptc && Math.max(m.width ?? 0, m.height ?? 0) <= 1200;
  }
  if (limpia) continue;
  const salida = await fotoLimpia(buf, f);
  await mkdir(GUARDADAS, { recursive: true });
  await rename(ruta, path.join(GUARDADAS, f));
  let destino = path.join(DIR, path.parse(f).name + '.jpg');
  for (let i = 2; existsSync(destino); i++) destino = path.join(DIR, `${path.parse(f).name}-${i}.jpg`);
  await writeFile(destino, salida);
  cambiadas++;
  console.log(`  ✓ ${f} → ${path.basename(destino)} (sin ubicación, máx. 1200 px)`);
}
console.log(cambiadas ? `Fotos preparadas: ${cambiadas}. Las originales están en «${GUARDADAS}».` : 'Fotos: todo listo.');

const { datos, error } = await leerMensajes();
if (error) {
  console.error('\n❌ El archivo mensajes-david.json tiene un error de escritura:\n   ' + error);
  console.error('   Suele ser una coma o unas comillas. Revísalo (o pídeselo a Claude) y vuelve a publicar.\n');
  process.exit(1);
}
const n = Array.isArray(datos.mensajes) ? datos.mensajes.length : 0;
console.log(`Mensajes: ${n} · Bienvenida: ${datos.bienvenida ? 'sí' : 'la de por defecto'}`);
