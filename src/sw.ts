/// <reference lib="webworker" />
// Service worker: guarda la app para que funcione sin conexión.
// En la Fase 2 aquí se añadirán los avisos push («push» y «notificationclick»).
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';
import { RangeRequestsPlugin } from 'workbox-range-requests';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> };

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Cualquier navegación dentro de /desenredo/ abre la app (también sin conexión)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

// Índice y mensajes de David: primero la red (para ver lo nuevo), si no hay conexión, la copia guardada
registerRoute(
  ({ url }) => url.pathname.includes('/contenido-david/') && url.pathname.endsWith('.json'),
  new NetworkFirst({ cacheName: 'contenido-david-json', networkTimeoutSeconds: 4 }),
);

// Fotos y audios de David: se guardan la primera vez y después salen de la caché
registerRoute(
  ({ url }) => url.pathname.includes('/contenido-david/') && !url.pathname.endsWith('.json'),
  new CacheFirst({
    cacheName: 'contenido-david',
    plugins: [new CacheableResponsePlugin({ statuses: [200] }), new RangeRequestsPlugin()],
  }),
);

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
