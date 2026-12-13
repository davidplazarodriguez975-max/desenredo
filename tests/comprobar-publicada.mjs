// Comprobación rápida de la web publicada en GitHub Pages (WebKit, iPhone 390×844).
// Uso: node tests/comprobar-publicada.mjs https://<usuario>.github.io/desenredo/
import { webkit, devices } from 'playwright';

const URL_APP = process.argv[2];
const r = [];
const ok = (c, m) => r.push(`${c ? '✅' : '❌'} ${m}`);
const errores = [];
const browser = await webkit.launch();
try {
  const opciones = { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, locale: 'es-ES', serviceWorkers: 'allow' };
  // Safari sin instalar
  const c1 = await browser.newContext(opciones);
  const p1 = await c1.newPage();
  p1.on('pageerror', (e) => errores.push(e.message));
  await p1.goto(URL_APP);
  ok(await p1.getByText('Ponla en tu pantalla de inicio').isVisible({ timeout: 10000 }).catch(() => false), 'Publicada: pantalla de instalación en Safari');
  const man = await p1.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json());
  ok(man.start_url === '/desenredo/' && man.scope === '/desenredo/' && man.display === 'standalone', 'Publicada: manifest correcto para /desenredo/');
  const indice = await p1.evaluate(async () => (await fetch('contenido-david/indice.json')).status);
  ok(indice === 200, 'Publicada: índice del contenido de David generado');
  await c1.close();
  // Instalada
  const c2 = await browser.newContext(opciones);
  await c2.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  const p2 = await c2.newPage();
  p2.on('pageerror', (e) => errores.push(e.message));
  p2.on('console', (m) => m.type() === 'error' && !/offline|internet|network/i.test(m.text()) && errores.push(m.text()));
  await p2.goto(URL_APP);
  ok(await p2.getByRole('button', { name: 'Empezar' }).isVisible({ timeout: 10000 }).catch(() => false), 'Publicada: bienvenida al abrir instalada');
  const sw = await p2.evaluate(async () => !!(await Promise.race([navigator.serviceWorker.ready, new Promise((s) => setTimeout(() => s(null), 10000))]))?.active);
  ok(sw, 'Publicada: service worker activo');
  await p2.reload();
  await p2.waitForTimeout(1500);
  await c2.setOffline(true);
  await p2.reload().catch(() => {});
  ok(await p2.getByRole('button', { name: 'Empezar' }).isVisible({ timeout: 10000 }).catch(() => false), 'Publicada: abre sin conexión después de la primera visita');
} catch (e) {
  r.push('❌ ' + e.message.split('\n')[0]);
} finally {
  await browser.close();
}
console.log(r.join('\n'));
console.log(`Errores en consola: ${errores.length}`);
errores.forEach((e) => console.log('  · ' + e));
