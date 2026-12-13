# Contenido de David 💛

Aquí van tus sorpresas para Irene. Salen de vez en cuando (más o menos 1 de cada 3 tareas
terminadas, al azar) y se quedan guardadas en «Mi rincón». La app funciona igual si esta carpeta
está vacía.

> ⚠️ **Importante: todo lo que pongas aquí es público.** El repositorio de GitHub es público y
> la web también: cualquiera que dé con el enlace podría verlo. Pon solo cosas que no te importe
> que vea un desconocido. Las fotos se publican **sin** la ubicación GPS (se quita sola), y las
> originales se guardan en la carpeta `originales-fotos`, que nunca se sube.

## 1. Fotos → carpeta `fotos/`

- Arrastra aquí fotos `.jpg`, `.png` o `.heic` (las del iPhone tal cual).
- Al publicar se convierten solas a JPG ligero (máximo 1200 px) y sin ubicación.

## 2. Audios → carpeta `audios/`

- Notas de voz del iPhone (`.m4a`) o `.mp3`.
- Para sacar una nota de voz del iPhone: app **Notas de voz** → toca la grabación → `···` →
  **Compartir** → **AirDrop** a tu Mac (o «Guardar en Archivos»). Luego arrástrala aquí.
- El nombre del archivo sale como título. Ponle un nombre bonito, p. ej. `Para cuando estés de bajón.m4a`.

## 3. Mensajes → archivo `mensajes-david.json`

Ábrelo con **TextEdit**. Antes, en TextEdit: menú **Edición → Sustituciones** y desmarca
**Comillas tipográficas** (si no, las comillas se estropean; aunque la app intenta arreglarlas).

Tiene tres partes:

- `bienvenida`: el texto que Irene verá la primera vez que abra la app.
- `titulos` (opcional): un título para una foto o un audio, por su nombre de archivo.
- `mensajes`: tu lista de mensajes. Cada uno tiene:
  - `texto`: lo que quieres decirle.
  - `estados`: cuándo puede salir: `con_pilas`, `normal`, `cansada`, `agobiada`, `de_bajon`.
    Pon `[]` (vacío) para que salga en cualquier estado.
  - `momento`: dónde sale:
    - `completar` → al terminar una tarea
    - `bloqueo` → cuando pulsa «Estoy bloqueada»
    - `inicio_dia` → el saludo de la pantalla principal
    - `fin_dia` → al final de «Hoy he conseguido»
    - `sorpresa` → como sorpresa desbloqueable (se guarda en «Mi rincón»)

Ejemplo completo (copia la forma; fíjate en las comas entre mensajes y en que el último no lleva):

```json
{
  "bienvenida": "Irene: esto es para ti. Sin prisas y sin culpas. — David",
  "titulos": {
    "IMG_1234.HEIC": "Aquella tarde en la playa",
    "Para cuando estés de bajón.m4a": "Para cuando estés de bajón"
  },
  "mensajes": [
    { "texto": "Estoy orgulloso de ti. Siempre.", "estados": ["de_bajon", "cansada"], "momento": "completar" },
    { "texto": "Respira. Esto es solo una tarea, no un examen de ti.", "estados": ["agobiada"], "momento": "bloqueo" },
    { "texto": "Hoy te invito a cenar donde tú quieras.", "estados": [], "momento": "sorpresa" }
  ]
}
```

Cuantos más mensajes pongas para `de_bajon`, más saldrán los tuyos cuando esté de bajón.

## 4. Publicar

Haz **doble clic** en `publicar.command` (en la carpeta principal del proyecto). Se abre una
ventana negra, prepara las fotos, comprueba los mensajes y lo sube. En 2-3 minutos está en la
web. Irene lo verá la próxima vez que abra la app con conexión.
