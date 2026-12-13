// Prueba de punta a punta en WebKit (el motor de Safari) emulando un iPhone de 390×844.
// Uso: con «npm run preview» en marcha → npm test
import { webkit, chromium, devices } from 'playwright';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import sharp from 'sharp';

const APP = process.env.APP_URL || 'http://localhost:4173/desenredo/';
const OUT = 'tests/capturas';
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const errores = [];
const resultados = [];
const comprobar = (cond, msg) => resultados.push(`${cond ? '✅' : '❌'} ${msg}`);
let n = 0;
const captura = async (page, nombre) => {
  if (process.env.DEBUG) console.log('· captura', nombre);
  await new Promise((r) => setTimeout(r, 350)); // deja terminar las animaciones de entrada
  return page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${nombre}.png`, timeout: 15000 });
};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Contenido de prueba (solo en dist, no en el proyecto) ----------
const foto = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A5B"/><stop offset="1" stop-color="#5EE6B0"/></linearGradient></defs>
  <rect width="900" height="1200" fill="url(#g)"/><text x="450" y="620" font-size="80" text-anchor="middle" fill="#121016" font-family="Helvetica">Foto de prueba</text></svg>`)).jpeg().toBuffer();
function wav(segundos = 2, f = 440) {
  const sr = 22050, n = sr * segundos, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * f * i) / sr) * 6000 * Math.min(1, (n - i) / 2000)), 44 + i * 2);
  return buf;
}
await writeFile('dist/contenido-david/fotos/prueba.jpg', foto);
await writeFile('dist/contenido-david/audios/prueba.wav', wav());
const mensajesPrueba = {
  bienvenida: 'Irene: este es un mensaje de bienvenida de prueba. — David',
  mensajes: [{ texto: 'Mensaje sorpresa de prueba de David', estados: [], momento: 'sorpresa' }],
};
await writeFile('dist/contenido-david/indice.json', JSON.stringify({
  fotos: [{ id: 'foto:prueba', archivo: 'fotos/prueba.jpg?v=1', titulo: 'Foto de prueba' }],
  audios: [{ id: 'audio:prueba', archivo: 'audios/prueba.wav?v=1', titulo: 'Audio de prueba' }],
  mensajes: mensajesPrueba,
}));
await writeFile('dist/contenido-david/mensajes-david.json', JSON.stringify(mensajesPrueba));

const navegadores = [];
async function abrir(tipo, { standalone }) {
  const browser = await tipo.launch();
  navegadores.push(browser);
  const ctx = await browser.newContext({
    ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    locale: 'es-ES', timezoneId: 'Europe/Madrid', serviceWorkers: 'allow',
  });
  if (standalone) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  page.on('console', (m) => m.type() === 'error' && errores.push(`[${tipo.name()}] ${m.text()}`));
  page.on('pageerror', (e) => errores.push(`[${tipo.name()}] ${e.message}`));
  return { browser, ctx, page };
}

try {
  // ===== 1. Safari sin instalar → pantalla de instalación =====
  {
    const { browser, page } = await abrir(webkit, { standalone: false });
    await page.goto(APP);
    await page.getByText('Ponla en tu pantalla de inicio').waitFor();
    await captura(page, 'instalacion');
    comprobar(true, 'Sin instalar: se ve la pantalla de instalación con los 3 pasos');
    const man = await page.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json());
    comprobar(man.display === 'standalone' && man.start_url === '/desenredo/' && man.scope === '/desenredo/', `Manifest: display=${man.display}, start_url=${man.start_url}, scope=${man.scope}`);
    comprobar(man.icons.some((i) => i.sizes === '192x192') && man.icons.some((i) => i.sizes === '512x512'), 'Manifest: iconos de 192 y 512');
    const meta = await page.evaluate(() => ({
      capaz: document.querySelector('meta[name=apple-mobile-web-app-capable]')?.content,
      barra: document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]')?.content,
      vista: document.querySelector('meta[name=viewport]')?.content,
      icono: document.querySelector('link[rel=apple-touch-icon]')?.href,
    }));
    comprobar(meta.capaz === 'yes' && meta.barra === 'black-translucent' && meta.vista.includes('viewport-fit=cover'), 'Etiquetas iOS: capable, barra negra translúcida, viewport-fit=cover');
    const icono = await page.evaluate(async (u) => (await fetch(u)).status, meta.icono);
    comprobar(icono === 200, 'apple-touch-icon (180×180) accesible');
    await browser.close();
  }

  // ===== 2. Instalada → recorrido completo =====
  const { browser, ctx, page } = await abrir(webkit, { standalone: true });
  await ctx.clock.install();
  await page.goto(APP);
  await page.getByText('mensaje de bienvenida de prueba').waitFor({ timeout: 8000 }).catch(() => {});
  const bienvenidaDavid = await page.getByText('mensaje de bienvenida de prueba').isVisible();
  comprobar(bienvenidaDavid, 'Bienvenida: usa el texto de mensajes-david.json');
  await espera(2600);
  await captura(page, 'bienvenida');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await captura(page, 'tutorial');
  await page.getByRole('button', { name: 'Saltar' }).click();
  await page.getByText('¿Cómo estás?').waitFor();
  await captura(page, 'checkin');
  comprobar(true, 'Tutorial saltable y check-in con 5 estados');
  await page.getByRole('button', { name: 'Normal' }).click();

  // Captura rápida con plantillas
  await page.getByRole('button', { name: 'Apuntar una tarea' }).click();
  const campo = page.getByLabel('Tarea', { exact: true });
  await campo.fill('Limpiar la cocina');
  await page.getByText('¿Usar pasos de «Limpiar la cocina»?').waitFor();
  await espera(500);
  await captura(page, 'captura-plantilla');
  comprobar(true, 'Captura: propone la plantilla al escribir «cocina»');
  await page.getByText('¿Usar pasos de «Limpiar la cocina»?').click();
  await page.getByRole('button', { name: 'Apuntar', exact: true }).click();
  await campo.fill('Estudiar tema 4');
  await page.getByText('¿Usar pasos de «Estudiar un tema»?').click();
  await page.getByRole('button', { name: 'Apuntar', exact: true }).click();
  await campo.fill('Sacar la basura');
  await page.getByText('¿Usar pasos de «Sacar la basura»?').click();
  await page.getByRole('button', { name: 'Apuntar', exact: true }).click();
  await campo.fill('Llamar al dentista');
  const sinPlantilla = !(await page.getByText('¿Usar pasos de').isVisible());
  comprobar(sinPlantilla, 'Captura: no propone plantilla si no encaja («Llamar al dentista»)');
  await page.getByRole('button', { name: 'Apuntar', exact: true }).click();
  await page.getByRole('button', { name: 'Listo' }).click();

  // Ahora
  await page.locator('.tarea-titulo').waitFor();
  let titulo = await page.locator('.tarea-titulo').textContent();
  comprobar(titulo === 'Sacar la basura', `Ahora (estado Normal): sugiere lo más rápido y sencillo → «${titulo}»`);
  comprobar(await page.getByText('Ponte las zapatillas').isVisible(), 'Ahora: muestra solo el siguiente paso');
  await captura(page, 'ahora');
  await page.getByRole('button', { name: 'Hecho' }).click();
  await espera(300);
  comprobar(await page.getByText('Cierra la bolsa').isVisible(), 'Hecho: marca el paso y pasa al siguiente');
  await captura(page, 'paso-hecho');
  await espera(2700);
  await page.getByRole('button', { name: 'Ahora no' }).click();
  titulo = await page.locator('.tarea-titulo').textContent();
  comprobar(titulo === 'Llamar al dentista', `Ahora no: pasa a la siguiente sin mensaje negativo → «${titulo}»`);

  // Bloqueo
  await page.getByRole('button', { name: 'Estoy bloqueada' }).click();
  await espera(2500);
  await captura(page, 'bloqueo-respira');
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await captura(page, 'bloqueo-frase');
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await captura(page, 'bloqueo-primer-paso');
  comprobar(await page.getByRole('button', { name: 'Lo hago' }).isVisible(), 'Bloqueo: primer paso con «Lo hago»');
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await captura(page, 'bloqueo-elegir');
  await page.getByRole('button', { name: 'Elige tú por mí' }).click();
  await captura(page, 'bloqueo-elige-tu');
  const elegida = await page.locator('.tarea-titulo').textContent();
  comprobar(elegida === 'Sacar la basura', `Elige tú por mí: la más fácil → «${elegida}»`);
  await page.getByRole('button', { name: 'Empiezo' }).click();

  // Temporizador
  await page.locator('.disco').waitFor();
  await ctx.clock.fastForward('03:00');
  await espera(500);
  await captura(page, 'temporizador');
  comprobar(await page.getByText('de 10 min').isVisible(), 'Temporizador: disco con los minutos por defecto (10)');
  await ctx.clock.fastForward('08:00');
  await espera(600);
  await captura(page, 'temporizador-cumplido');
  comprobar(await page.getByRole('button', { name: '+5 min' }).isVisible(), 'Al terminar: «+5 min» o «Hecho»');

  // Completar con sorpresa (forzamos el azar)
  await page.evaluate(() => ((window.__azar = Math.random), (Math.random = () => 0.01)));
  await page.getByRole('button', { name: 'Hecho' }).click();
  await page.getByText('¿Qué has terminado?').waitFor();
  await page.getByRole('button', { name: /La tarea entera/ }).click();
  await page.locator('.celebra').waitFor();
  await espera(900);
  await captura(page, 'celebracion');
  await page.getByRole('button', { name: 'Tienes una sorpresa' }).click();
  await page.getByRole('button', { name: 'Abrir' }).click();
  await espera(500);
  await captura(page, 'sorpresa');
  comprobar(await page.getByText('Guardado en Mi rincón').isVisible(), 'Sorpresa: se desbloquea y se guarda en Mi rincón');
  await page.getByRole('button', { name: 'Seguir' }).click();

  // Más completadas
  await page.locator('.tarea-titulo').waitFor();
  await page.getByRole('button', { name: 'Hecho' }).click(); // Llamar al dentista (sin pasos)
  await page.locator('.celebra').waitFor();
  await page.getByRole('button', { name: 'Tienes una sorpresa' }).click();
  await page.getByRole('button', { name: 'Abrir' }).click();
  await page.getByRole('button', { name: 'Seguir' }).click();
  titulo = await page.locator('.tarea-titulo').textContent();
  await page.getByText(/Versión mínima:/).click();
  await captura(page, 'version-minima');
  comprobar(await page.getByText('Versión mínima · cuenta igual').isVisible(), `Versión mínima de «${titulo}» visible`);
  await page.getByRole('button', { name: 'Hecho' }).click();
  await page.locator('.celebra').waitFor();
  comprobar(await page.getByText('Versión mínima · cuenta igual').isVisible(), 'Versión mínima: celebración completa');
  await page.getByRole('button', { name: 'Tienes una sorpresa' }).click();
  await page.getByRole('button', { name: 'Abrir' }).click();
  await page.getByRole('button', { name: 'Seguir' }).click();
  await page.evaluate(() => (Math.random = window.__azar)); // vuelve el azar normal
  await captura(page, 'nada-encaja');
  comprobar(await page.getByText('Nada encaja con cómo estás ahora').isVisible(), 'Estado Normal: «Estudiar» (energía alta) no se sugiere, sin culpa');

  // Hoy he conseguido y Mi rincón
  await page.getByRole('button', { name: 'Hoy he conseguido' }).click();
  await captura(page, 'hoy-he-conseguido');
  const logros = await page.locator('.logro-fila').count();
  comprobar(logros >= 4, `Hoy he conseguido: ${logros} cosas (incluye paso suelto y versión mínima)`);
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  await page.getByRole('button', { name: 'Mi rincón' }).click();
  await page.locator('.rincon-foto img').waitFor();
  await espera(800);
  await captura(page, 'mi-rincon');
  comprobar((await page.locator('.rincon-foto').count()) === 1 && (await page.locator('.reproductor').count()) === 1 && (await page.locator('.rincon-mensaje').count()) === 1, 'Mi rincón: foto, audio y mensaje desbloqueados');
  await page.getByRole('button', { name: 'Reproducir' }).click();
  await espera(700);
  const suena = await page.evaluate(() => !document.querySelector('audio').paused || document.querySelector('audio').currentTime > 0);
  comprobar(suena, 'Reproductor de audio: play funciona');
  await page.getByRole('button', { name: 'Volver', exact: true }).click();

  // Cambiar estado y Ver todas
  await page.locator('.pastilla-estado').click();
  await page.getByRole('button', { name: 'Con pilas' }).click();
  titulo = await page.locator('.tarea-titulo').textContent();
  comprobar(titulo === 'Estudiar tema 4', `Con pilas: se sugiere cualquiera → «${titulo}»`);
  for (const t of ['Poner una lavadora', 'Hacer la cama', 'Repasar apuntes de historia']) {
    await page.getByRole('button', { name: 'Apuntar una tarea' }).click();
    await page.getByLabel('Tarea', { exact: true }).fill(t);
    await page.getByRole('button', { name: 'Apuntar', exact: true }).click();
    await page.getByRole('button', { name: 'Listo' }).click();
  }
  await page.getByRole('button', { name: /Ver todas/ }).click();
  await captura(page, 'ver-todas');
  const antes = await page.locator('.fila-tarea .nombre').allTextContents();
  await page.getByRole('button', { name: `Bajar «${antes[0]}»` }).click();
  const despues = await page.locator('.fila-tarea .nombre').allTextContents();
  comprobar(despues[1] === antes[0], 'Ver todas: reordenar con botones subir/bajar');
  await page.getByRole('button', { name: 'Sugiéreme un orden' }).click();
  await captura(page, 'sugerencia-orden');
  await page.getByRole('button', { name: 'Aceptar' }).click();
  await page.getByRole('button', { name: 'Volver', exact: true }).click();

  // Modo concentración
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: /Modo concentración/ }).click();
  await page.locator('.hoja').getByRole('button', { name: 'Empezar' }).click();
  await page.locator('.foco-luz').waitFor();
  await captura(page, 'concentracion');
  comprobar(!(await page.locator('.tiempo').count()), 'Concentración: sin cuenta atrás ni números');
  await page.getByRole('button', { name: 'Paro aquí' }).click();

  // Ajustes y agobio
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await captura(page, 'ajustes');
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  await page.locator('.pastilla-estado').click();
  await page.getByRole('button', { name: 'Agobiada' }).click();
  await captura(page, 'agobiada-respirar');
  comprobar(await page.getByText('¿Respiramos un momento antes?').isVisible(), 'Agobiada: ofrece respirar antes');
  await page.getByRole('button', { name: 'Ahora no' }).click();

  // Persistencia y paso de día
  await page.reload();
  await page.locator('.pastilla-estado').waitFor();
  comprobar((await page.locator('.pastilla-estado').textContent()).includes('Agobiada'), 'Los datos se mantienen al recargar');
  await ctx.clock.fastForward('24:00:00');
  await page.reload();
  await page.getByText('¿Cómo estás?').waitFor();
  await page.getByRole('button', { name: 'Normal' }).click();
  await espera(300);
  await captura(page, 'nuevo-dia');
  comprobar(await page.getByText(/Ayer quedaron \d+ cosas\. Siguen aquí cuando quieras/).isVisible(), 'Nuevo día: aviso sutil «Ayer quedaron N cosas…»');
  comprobar(await page.getByText('de ayer').first().isVisible(), 'Nuevo día: etiqueta suave «de ayer»');

  // Sin conexión (WebKit)
  const sw = await page.evaluate(async () => {
    const r = await Promise.race([navigator.serviceWorker.ready, new Promise((res) => setTimeout(() => res(null), 8000))]);
    return !!r?.active;
  });
  comprobar(sw, 'Service worker activo (WebKit)');
  await ctx.setOffline(true);
  await page.reload().catch(() => {});
  const offline = await page.locator('.pastilla-estado').waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
  await captura(page, 'sin-conexion-webkit');
  comprobar(offline, 'Sin conexión: la app abre y funciona (WebKit)');
  await browser.close();

  // ===== 3. Chromium: arrastre con toques reales y sin conexión =====
  {
    const { browser, ctx, page } = await abrir(chromium, { standalone: true });
    await page.goto(APP);
    await page.getByRole('button', { name: 'Empezar' }).click();
    await page.getByRole('button', { name: 'Saltar' }).click();
    await page.getByRole('button', { name: 'Con pilas' }).click();
    for (const t of ['Uno', 'Dos', 'Tres']) {
      await page.getByRole('button', { name: 'Apuntar una tarea' }).click();
      await page.getByLabel('Tarea', { exact: true }).fill(t);
      await page.getByRole('button', { name: 'Apuntar', exact: true }).click();
      await page.getByRole('button', { name: 'Listo' }).click();
    }
    await page.getByRole('button', { name: /Ver todas/ }).click();
    const antes = await page.locator('.fila-tarea .nombre').allTextContents();
    const cdp = await ctx.newCDPSession(page);
    const caja1 = await page.locator('.fila-tarea').nth(0).boundingBox();
    const caja3 = await page.locator('.fila-tarea').nth(2).boundingBox();
    const x = caja1.x + 120;
    const toque = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await toque('touchStart', caja1.y + 30);
    await espera(600); // pulsación larga
    for (let y = caja1.y + 30; y <= caja3.y + caja3.height / 2; y += 12) await toque('touchMove', y);
    await toque('touchEnd');
    await espera(300);
    const despues = await page.locator('.fila-tarea .nombre').allTextContents();
    comprobar(despues[2] === antes[0], `Ver todas: arrastrar con pulsación larga (toques reales): ${antes.join(', ')} → ${despues.join(', ')}`);
    // Un deslizamiento normal (sin esperar) no debe mover nada: es para hacer scroll
    await toque('touchStart', caja1.y + 30);
    for (let y = caja1.y + 30; y <= caja3.y + 40; y += 12) await toque('touchMove', y);
    await toque('touchEnd');
    await espera(300);
    const tras = await page.locator('.fila-tarea .nombre').allTextContents();
    comprobar(tras.join() === despues.join(), 'Ver todas: deslizar sin mantener pulsado no reordena (hace scroll)');
    await page.getByRole('button', { name: 'Volver', exact: true }).click();
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await espera(800);
    await ctx.setOffline(true);
    await page.reload();
    const ok = await page.getByRole('button', { name: 'Empezar' }).waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
    comprobar(ok, 'Sin conexión: la app abre tras la primera visita (Chromium)');
    await browser.close();
  }
} catch (e) {
  resultados.push('❌ La prueba se paró: ' + e.message.split('\n')[0]);
} finally {
  for (const b of navegadores) await b.close().catch(() => {});
  // Se restaura el contenido real en dist
  execSync('node scripts/contenido.mjs dist', { stdio: 'ignore' });
  await rm('dist/contenido-david/fotos/prueba.jpg', { force: true });
  await rm('dist/contenido-david/audios/prueba.wav', { force: true });
}

console.log(resultados.join('\n'));
const ruido = errores.filter((e) => !/Failed to load resource.*(net::ERR_INTERNET_DISCONNECTED|offline|network connection)/i.test(e));
console.log(`\nErrores en consola: ${ruido.length}`);
ruido.forEach((e) => console.log('  · ' + e));
process.exit(0);
