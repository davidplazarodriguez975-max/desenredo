// Prepara el contenido de David para la web: fotos a JPG optimizado (máx. 1200 px),
// audios con nombres limpios, mensajes revisados e índice automático (indice.json).
// Uso: node scripts/contenido.mjs dist   (se ejecuta solo con «npm run build»)
import { readdir, readFile, writeFile, mkdir, rm, copyFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import heicConvert from 'heic-convert';

const ORIGEN = 'public/contenido-david';
const DESTINO = path.join(process.argv[2] || 'dist', 'contenido-david');
const FOTOS = /\.(jpe?g|png|heic|heif|webp)$/i;
const AUDIOS = /\.(m4a|mp3|aac|wav|caf|ogg)$/i;

export const slug = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'archivo';
const hash = (buf) => createHash('sha1').update(buf).digest('hex').slice(0, 8);
const listar = async (dir) => {
  try {
    return (await readdir(dir)).filter((f) => !f.startsWith('.')).sort();
  } catch {
    return [];
  }
};

/** Lee el JSON de David con manga ancha (comillas «inteligentes», comas sobrantes). */
export function leerJSONFlexible(texto) {
  const intentos = [
    (t) => t,
    (t) => t.replace(/^﻿/, '').replace(/[“”„‟″]/g, '"'),
    (t) => t.replace(/^﻿/, '').replace(/[“”„‟″]/g, '"').replace(/,\s*([}\]])/g, '$1'),
  ];
  let error;
  for (const arreglo of intentos) {
    try {
      return JSON.parse(arreglo(texto));
    } catch (e) {
      error = e;
    }
  }
  throw error;
}

export async function leerMensajes() {
  let texto;
  try {
    texto = await readFile(path.join(ORIGEN, 'mensajes-david.json'), 'utf8');
  } catch {
    return { datos: {}, error: null };
  }
  try {
    return { datos: leerJSONFlexible(texto), error: null };
  } catch (e) {
    return { datos: {}, error: e.message };
  }
}

/** Convierte una foto (también HEIC del iPhone) a JPG ≤1200 px, sin datos de ubicación. */
export async function fotoLimpia(buffer, nombre) {
  let entrada = buffer;
  if (/\.(heic|heif)$/i.test(nombre)) {
    entrada = Buffer.from(await heicConvert({ buffer, format: 'JPEG', quality: 0.95 }));
  }
  return sharp(entrada)
    .rotate() // respeta la orientación de la cámara
    .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true }) // sharp no copia los metadatos (ni el GPS)
    .toBuffer();
}

async function main() {
  await mkdir(DESTINO, { recursive: true });
  const { datos, error } = await leerMensajes();
  if (error) {
    console.warn('\n⚠️  mensajes-david.json tiene un error y no se ha podido leer:\n   ' + error + '\n   La app funcionará, pero sin tus mensajes hasta que lo arregles.\n');
  }
  const titulos = (datos && typeof datos.titulos === 'object' && datos.titulos) || {};

  // Fotos
  await rm(path.join(DESTINO, 'fotos'), { recursive: true, force: true });
  await mkdir(path.join(DESTINO, 'fotos'), { recursive: true });
  const fotos = [];
  const usados = new Set();
  for (const f of await listar(path.join(ORIGEN, 'fotos'))) {
    if (!FOTOS.test(f)) continue;
    try {
      const buf = await fotoLimpia(await readFile(path.join(ORIGEN, 'fotos', f)), f);
      let nombre = slug(path.parse(f).name);
      while (usados.has(nombre)) nombre += '-2';
      usados.add(nombre);
      await writeFile(path.join(DESTINO, 'fotos', nombre + '.jpg'), buf);
      fotos.push({ id: 'foto:' + nombre, archivo: `fotos/${nombre}.jpg?v=${hash(buf)}`, ...(titulos[f] ? { titulo: String(titulos[f]) } : {}) });
    } catch (e) {
      console.warn(`⚠️  No he podido convertir la foto «${f}»: ${e.message}`);
    }
  }

  // Audios
  await rm(path.join(DESTINO, 'audios'), { recursive: true, force: true });
  await mkdir(path.join(DESTINO, 'audios'), { recursive: true });
  const audios = [];
  for (const f of await listar(path.join(ORIGEN, 'audios'))) {
    if (!AUDIOS.test(f)) continue;
    const { name, ext } = path.parse(f);
    const nombre = slug(name) + ext.toLowerCase();
    const origen = path.join(ORIGEN, 'audios', f);
    await copyFile(origen, path.join(DESTINO, 'audios', nombre));
    const info = await stat(origen);
    audios.push({ id: 'audio:' + slug(name), archivo: `audios/${nombre}?v=${hash(Buffer.from(String(info.size) + info.mtimeMs))}`, ...(titulos[f] ? { titulo: String(titulos[f]) } : { titulo: name }) });
  }

  // Mensajes (copia limpia) e índice
  await writeFile(path.join(DESTINO, 'mensajes-david.json'), JSON.stringify(datos ?? {}, null, 2));
  await rm(path.join(DESTINO, 'README.md'), { force: true });
  const indice = { generado: new Date().toISOString(), fotos, audios, mensajes: datos ?? {} };
  await writeFile(path.join(DESTINO, 'indice.json'), JSON.stringify(indice, null, 2));
  const n = Array.isArray(datos?.mensajes) ? datos.mensajes.length : 0;
  console.log(`Contenido de David: ${fotos.length} fotos, ${audios.length} audios, ${n} mensajes.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
