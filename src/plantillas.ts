// Plantillas de pasos. El primer paso siempre es ridículamente fácil.
import { plantillasGuardadas } from './almacen';
import type { Plantilla } from './tipos';

export const PLANTILLAS_BASE: Plantilla[] = [
  {
    id: 'cocina',
    nombre: 'Limpiar la cocina',
    palabras: ['cocina', 'encimera', 'vitro', 'vitroceramica', 'fogones'],
    categoria: 'casa', duracion: 'larga', energia: 'media',
    pasos: [
      'Ponte música que te guste',
      'Coge una bolsa de basura y tira lo que sobre',
      'Lleva los platos sucios al fregadero',
      'Guarda lo que esté fuera de su sitio',
      'Friega los platos o llena el lavavajillas',
      'Pasa un trapo por la encimera',
      'Limpia la vitro o los fuegos',
      'Barre el suelo',
      'Mira la cocina un momento: ya está',
    ],
    minima: 'Solo despejar y limpiar la encimera',
  },
  {
    id: 'lavadora',
    nombre: 'Poner y tender una lavadora',
    palabras: ['lavadora', 'colada', 'tender', 'tendedero', 'ropa sucia', 'lavar ropa', 'lavar la ropa'],
    categoria: 'casa', duracion: 'corta', energia: 'baja',
    pasos: [
      'Coge el cesto de la ropa sucia',
      'Separa lo oscuro de lo claro',
      'Mete una tanda en la lavadora',
      'Echa el detergente y dale a empezar',
      'Pon una alarma para cuando acabe',
      'Saca la ropa a un cesto',
      'Abre el tendedero',
      'Tiende lo grande',
      'Tiende lo pequeño',
    ],
    minima: 'Solo meter la ropa y darle a empezar',
  },
  {
    id: 'habitacion',
    nombre: 'Ordenar la habitación',
    palabras: ['habitacion', 'cuarto', 'dormitorio', '~ordenar', '~recoger'],
    categoria: 'casa', duracion: 'larga', energia: 'media',
    pasos: [
      'Ponte una canción',
      'Coge una bolsa y recoge la basura que veas',
      'Junta la ropa sucia en el cesto',
      'Dobla o cuelga la ropa limpia',
      'Lleva a su sitio lo que no es de la habitación',
      'Despeja la mesilla',
      'Despeja la mesa o el escritorio',
      'Mira el suelo: que no quede nada',
    ],
    minima: 'Solo recoger la ropa del suelo',
  },
  {
    id: 'cama',
    nombre: 'Hacer la cama',
    palabras: ['cama', 'sabanas', 'edredon'],
    categoria: 'casa', duracion: 'rapida', energia: 'baja',
    pasos: [
      'Quita los cojines',
      'Estira la sábana de abajo',
      'Estira la sábana de arriba y el edredón',
      'Ahueca la almohada',
      'Vuelve a poner los cojines',
    ],
    minima: 'Solo estirar el edredón',
  },
  {
    id: 'platos',
    nombre: 'Fregar los platos',
    palabras: ['platos', 'fregar los platos', 'fregadero', 'vajilla', 'lavavajillas', 'cacharros'],
    categoria: 'casa', duracion: 'corta', energia: 'baja',
    pasos: [
      'Ponte un pódcast o música',
      'Llena el fregadero con agua caliente y jabón',
      'Friega primero los vasos',
      'Luego los platos',
      'Luego los cubiertos',
      'Al final, sartenes y ollas',
      'Deja todo escurriendo',
    ],
    minima: 'Solo los vasos y los cubiertos',
  },
  {
    id: 'basura',
    nombre: 'Sacar la basura',
    palabras: ['basura', 'reciclaje', 'reciclar', 'contenedor', 'vidrio', 'carton'],
    categoria: 'casa', duracion: 'rapida', energia: 'baja',
    pasos: [
      'Ponte las zapatillas',
      'Cierra la bolsa',
      'Pon una bolsa nueva en el cubo',
      'Baja y tírala',
      'Lávate las manos',
    ],
    minima: 'Solo cerrar la bolsa y dejarla junto a la puerta',
  },
  {
    id: 'bano',
    nombre: 'Limpiar el baño',
    palabras: ['bano', 'aseo', 'wc', 'vater', 'ducha', 'banera', 'lavabo'],
    categoria: 'casa', duracion: 'larga', energia: 'media',
    pasos: [
      'Ponte música',
      'Coge los productos y una bayeta',
      'Quita lo que haya encima del lavabo',
      'Echa producto en el váter y déjalo actuar',
      'Limpia el lavabo y el grifo',
      'Limpia el espejo',
      'Pasa la escobilla por el váter',
      'Limpia la ducha o la bañera',
      'Cambia la toalla',
      'Friega el suelo',
    ],
    minima: 'Solo el lavabo y el espejo',
  },
  {
    id: 'compra',
    nombre: 'Hacer la compra (con lista)',
    palabras: ['compra', 'super', 'supermercado', 'mercadona', 'lidl', 'carrefour', '~comprar'],
    categoria: 'casa', duracion: 'larga', energia: 'media',
    pasos: [
      'Abre las notas del móvil',
      'Mira la nevera y apunta lo que falta',
      'Mira la despensa y apunta lo que falta',
      'Mira el baño (papel, champú…) y apunta',
      'Coge bolsas',
      'Ve al súper',
      'Compra lo de la lista (y algo rico)',
      'Guarda primero lo que va a la nevera',
    ],
    minima: 'Solo hacer la lista',
  },
  {
    id: 'suelo',
    nombre: 'Barrer o pasar la aspiradora',
    palabras: ['barrer', 'aspiradora', 'aspirar', 'suelo', 'fregona', 'fregar el suelo', 'polvo'],
    categoria: 'casa', duracion: 'corta', energia: 'baja',
    pasos: [
      'Enchufa la aspiradora o coge la escoba',
      'Quita lo que haya por el suelo',
      'Empieza por la habitación más lejana',
      'Ve avanzando hacia la puerta',
      'Vacía el depósito o el recogedor',
      'Guárdala en su sitio',
    ],
    minima: 'Solo la habitación donde más se nota',
  },
  {
    id: 'tema',
    nombre: 'Estudiar un tema',
    palabras: ['~estudiar', 'tema', 'temario', 'leccion', 'unidad'],
    categoria: 'estudios', duracion: 'larga', energia: 'alta',
    pasos: [
      'Ponte agua cerca y el móvil lejos',
      'Abre los apuntes por el tema que toca',
      'Lee solo los títulos y subtítulos',
      'Lee el primer apartado',
      'Subraya lo importante de ese apartado',
      'Sigue con el siguiente apartado',
      'Cierra los apuntes y di en voz alta lo que recuerdes',
      'Marca lo que no tengas claro',
    ],
    minima: '10 minutos con el primer apartado',
  },
  {
    id: 'resumen',
    nombre: 'Hacer un resumen o esquema',
    palabras: ['resumen', 'resumir', 'esquema', 'mapa conceptual', 'esquemas'],
    categoria: 'estudios', duracion: 'larga', energia: 'media',
    pasos: [
      'Coge folios y un boli que te guste',
      'Abre los apuntes del tema',
      'Escribe el título arriba',
      'Apunta los apartados principales',
      'Debajo de cada uno, 2 o 3 ideas clave',
      'Añade flechas o colores si te ayuda',
      'Repásalo de un vistazo',
    ],
    minima: 'Solo apuntar los apartados principales',
  },
  {
    id: 'examen',
    nombre: 'Preparar un examen',
    palabras: ['examen', 'examenes', 'parcial', '~final', 'recuperacion', 'oposicion'],
    categoria: 'estudios', duracion: 'larga', energia: 'alta',
    pasos: [
      'Apunta la fecha del examen',
      'Haz una lista con los temas que entran',
      'Marca los que mejor y peor llevas',
      'Elige uno de los que peor llevas',
      'Estúdialo 25 minutos',
      'Haz una pausa de 5 minutos',
      'Haz un par de preguntas o ejercicios tipo examen',
      'Apunta qué tema toca la próxima vez',
    ],
    minima: 'Solo hacer la lista de temas',
  },
  {
    id: 'trabajo',
    nombre: 'Hacer un trabajo o entrega',
    palabras: ['trabajo', 'entrega', 'entregar', 'tfg', 'tfm', 'practica', 'proyecto', 'redaccion', 'informe', 'presentacion'],
    categoria: 'estudios', duracion: 'larga', energia: 'alta',
    pasos: [
      'Abre el documento (o crea uno vacío)',
      'Copia el enunciado arriba del todo',
      'Escribe la fecha de entrega',
      'Apunta los apartados que hay que hacer',
      'Escribe una frase en el primer apartado, aunque sea mala',
      'Sigue con ese apartado 15 minutos',
      'Guarda el archivo',
    ],
    minima: 'Solo abrir el documento y escribir los apartados',
  },
  {
    id: 'apuntes',
    nombre: 'Repasar apuntes',
    palabras: ['repasar', 'repaso', 'apuntes', 'pasar a limpio'],
    categoria: 'estudios', duracion: 'corta', energia: 'media',
    pasos: [
      'Saca los apuntes',
      'Léelos por encima',
      'Subraya 3 cosas importantes',
      'Pasa a limpio lo que no se entienda',
      'Apunta las dudas para preguntar',
    ],
    minima: 'Solo leerlos por encima',
  },
  {
    id: 'ejercicios',
    nombre: 'Hacer ejercicios',
    palabras: ['ejercicios', 'ejercicio', 'problemas', 'deberes', 'actividades', 'tarea de clase'],
    categoria: 'estudios', duracion: 'larga', energia: 'media',
    pasos: [
      'Abre el cuaderno y el libro',
      'Lee el enunciado del primer ejercicio',
      'Copia los datos',
      'Inténtalo (vale equivocarse)',
      'Si te atascas, mira un ejemplo o la solución',
      'Pasa al siguiente',
      'Marca los que quieras preguntar',
    ],
    minima: 'Solo el primer ejercicio',
  },
  {
    id: 'tramite',
    nombre: 'Hacer un trámite o papeleo',
    palabras: ['tramite', 'papeleo', 'papeles', 'formulario', 'cita previa', 'banco', 'factura', 'matricula', 'beca'],
    categoria: 'otra', duracion: 'corta', energia: 'media',
    pasos: [
      'Abre una nota en el móvil',
      'Apunta qué necesitas exactamente',
      'Reúne los papeles o datos',
      'Abre la web o pide la cita',
      'Rellena lo que puedas',
      'Envíalo o déjalo preparado',
      'Apunta si queda algo pendiente',
    ],
    minima: 'Solo apuntar qué hace falta',
  },
];

export const normalizar = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

export function todasLasPlantillas(): Plantilla[] {
  const { propias, editadas } = plantillasGuardadas.value;
  return [...propias, ...PLANTILLAS_BASE.map((p) => editadas[p.id] || p)];
}

/** Busca la plantilla que mejor encaja con lo que está escribiendo. Gana la palabra clave más larga. */
export function buscarPlantilla(texto: string): Plantilla | undefined {
  const t = ' ' + normalizar(texto) + ' ';
  if (t.trim().length < 3) return undefined;
  let mejor: Plantilla | undefined;
  let largo = -Infinity;
  for (const p of todasLasPlantillas()) {
    for (const palabra of p.palabras) {
      // Las palabras que empiezan por «~» son genéricas (verbos) y pesan menos que las concretas
      const debil = palabra.startsWith('~');
      const w = normalizar(palabra.replace(/^~/, ''));
      if (!w) continue;
      const re = new RegExp(`(^|[^a-z0-9ñ])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(es|s)?([^a-z0-9ñ]|$)`);
      const puntos = w.length - (debil ? 20 : 0);
      if (re.test(t) && puntos > largo) {
        mejor = p;
        largo = puntos;
      }
    }
  }
  return mejor;
}
