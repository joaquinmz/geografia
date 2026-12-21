import type { Lang, Text } from '../../../lib/i18n';
import type { MascotSpecies } from './Mascot';

export interface MascotProfile {
  id: MascotSpecies;
  name: string;
  role: Text;
  greeting: Text;
}

export const MASCOT_PROFILES: MascotProfile[] = [
  {
    id: 'guacamayo',
    name: 'Roco',
    role: { es: 'Guía del mundo', en: 'World guide' },
    greeting: { es: '¿Listo para viajar por el tiempo?', en: 'Ready to travel through time?' },
  },
  {
    id: 'pinguino',
    name: 'Pipo',
    role: { es: 'Curioso de la ciencia', en: 'Science explorer' },
    greeting: { es: 'Cada gran idea empezó con una buena pregunta.', en: 'Every great idea started with a good question.' },
  },
  {
    id: 'rinoceronte',
    name: 'Turo',
    role: { es: 'Estratega histórico', en: 'History strategist' },
    greeting: { es: 'Observa bien los mapas y las rutas de cada campaña.', en: 'Watch the maps and routes closely.' },
  },
  {
    id: 'lemur',
    name: 'Lumi',
    role: { es: 'Explorador de atlas', en: 'Atlas explorer' },
    greeting: { es: 'Conozco cada rincón del globo. ¿Empezamos?', en: 'I know every corner of the globe. Ready?' },
  },
  {
    id: 'panda_rojo',
    name: 'Bruma',
    role: { es: 'Cronista tranquilo', en: 'Calm chronicler' },
    greeting: { es: 'Ponte cómodo: hoy toca una gran historia.', en: 'Get comfortable — time for a great story.' },
  },
  {
    id: 'camaleon',
    name: 'Cami',
    role: { es: 'Ojo para los detalles', en: 'Eye for details' },
    greeting: { es: 'Fíjate en las fechas y las fotos: guardan pistas.', en: 'Watch the dates and photos — they hide clues.' },
  },
  {
    id: 'mono',
    name: 'Miko',
    role: { es: 'Aventurero inquieto', en: 'Restless adventurer' },
    greeting: { es: '¡Una clase corta y a sumar otra estrella!', en: 'One short lesson to earn another star!' },
  },
  {
    id: 'rana',
    name: 'Croki',
    role: { es: 'Salto entre épocas', en: 'Era hopper' },
    greeting: { es: 'De un salto pasamos de la Prehistoria al siglo XX.', en: 'One leap from Prehistory to the 20th century.' },
  },
];

export function profileOf(species: MascotSpecies): MascotProfile {
  return MASCOT_PROFILES.find((m) => m.id === species) ?? MASCOT_PROFILES[0];
}

const TAPS: Text[] = [
  { es: '¡Eh, eso hace cosquillas! Vamos a ver una clase.', en: 'Hey, that tickles! Let’s watch a lesson.' },
  { es: 'Si aciertas varias seguidas, entramos en racha.', en: 'Get a few right in a row to build a streak.' },
  { es: 'Toca cualquier punto del globo para descubrir su historia.', en: 'Tap any place on the globe to discover its story.' },
  { es: 'Cada clase dura solo un par de minutos y se recuerda mejor con el mapa.', en: 'Each lesson takes just a couple of minutes and sticks better with the map.' },
  { es: 'Puedes cambiar de compañero cuando quieras.', en: 'You can switch companions whenever you like.' },
];

const RIGHT_LINES: Text[] = [
  { es: '¡Clavado! Muy bien visto.', en: 'Spot on! Great catch.' },
  { es: '¡A la primera! Se nota que estás atento.', en: 'Right on target! Sharp focus.' },
  { es: '¡Exacto! Ese detalle no se te escapa.', en: 'Exactly right! Nothing gets past you.' },
];

const STREAK_LINES: Text[] = [
  { es: '¡Menuda racha! Vas imparable.', en: 'What a streak! Unstoppable.' },
  { es: '¡Otra seguida! Dominas esta época.', en: 'Another one in a row! You own this era.' },
  { es: '¡Racha encendida! Sigue así.', en: 'Streak on fire! Keep it going.' },
];

const ENCOURAGE_LINES: Text[] = [
  { es: '¡Casi! Ahora seguro que no se te olvida.', en: 'Close! Now you will definitely remember it.' },
  { es: 'No pasa nada: aprender también es fallar y descubrir por qué.', en: 'No worries — learning is also about discovering why.' },
  { es: 'Buen intento. Quédate con el dato para la próxima.', en: 'Good try. Keep that fact for next time.' },
];

export function pickTapLine(index: number, lang: Lang): string {
  return TAPS[index % TAPS.length][lang];
}

export function pickAnswerReaction(right: boolean, streak: number, idx: number, lang: Lang): string {
  if (!right) return ENCOURAGE_LINES[idx % ENCOURAGE_LINES.length][lang];
  if (streak >= 2) return STREAK_LINES[idx % STREAK_LINES.length][lang];
  return RIGHT_LINES[idx % RIGHT_LINES.length][lang];
}

export function pickHubGreeting(
  species: MascotSpecies,
  doneCount: number,
  streakDays: number,
  nextTitle: string | null,
  lang: Lang,
): string {
  if (streakDays >= 2) {
    return lang === 'es'
      ? `Llevas ${streakDays} días seguidos explorando. ${nextTitle ? `Hoy toca «${nextTitle}».` : '¿Repasamos una clase?'}`
      : `${streakDays} days in a row! ${nextTitle ? `Up next: “${nextTitle}”.` : 'Ready to review a lesson?'}`;
  }
  if (doneCount === 0) {
    return nextTitle
      ? lang === 'es'
        ? `¡Hola! Soy ${profileOf(species).name}. Empecemos por «${nextTitle}».`
        : `Hi! I’m ${profileOf(species).name}. Let’s start with “${nextTitle}”.`
      : profileOf(species).greeting[lang];
  }
  if (nextTitle) {
    return lang === 'es'
      ? `Ya llevas ${doneCount} ${doneCount === 1 ? 'clase completada' : 'clases completadas'}. ¿Seguimos con «${nextTitle}»?`
      : `${doneCount} ${doneCount === 1 ? 'lesson' : 'lessons'} completed. Ready for “${nextTitle}”?`;
  }
  return profileOf(species).greeting[lang];
}
