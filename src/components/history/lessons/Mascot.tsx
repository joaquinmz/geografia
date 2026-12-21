import { useId } from 'react';
import './mascot.css';

/**
 * Mascotas de las clases: peluches en SVG por partes, animados solo con CSS
 * (mascot.css). Un animal por curso: guacamayo (mundo), pingüino (ciencia),
 * rinoceronte (guerras) y lémur (geografía); los demás se pueden elegir.
 */
export type MascotSpecies = 'guacamayo' | 'pinguino' | 'rinoceronte' | 'lemur' | 'panda_rojo' | 'camaleon' | 'mono' | 'rana';
export type MascotState = 'idle' | 'talk' | 'point' | 'surprised' | 'sad' | 'cheer' | 'think' | 'wave' | 'streak' | 'encourage';

export const MASCOTS: { id: MascotSpecies; name: string }[] = [
  { id: 'guacamayo', name: 'Roco' },
  { id: 'pinguino', name: 'Pipo' },
  { id: 'rinoceronte', name: 'Turo' },
  { id: 'lemur', name: 'Lumi' },
  { id: 'panda_rojo', name: 'Bruma' },
  { id: 'camaleon', name: 'Cami' },
  { id: 'mono', name: 'Miko' },
  { id: 'rana', name: 'Croki' },
];

interface MascotProps {
  species?: MascotSpecies;
  state?: MascotState;
  size?: number;
  flip?: boolean;
  reducedMotion?: boolean;
  className?: string;
}

interface SpeciesCfg {
  headLight: string;
  headMid: string;
  headDark: string;
  bodyLight: string;
  bodyDark: string;
  belly: string;
  iris: string;
  stroke: string;
  eyelid: string;
  feet: string;
  blush: string;
  eyeY: number;
  eyeDx: number;
}

const SPECIES_CONFIG: Record<MascotSpecies, SpeciesCfg> = {
  guacamayo: {
    headLight: '#FF4D6D',
    headMid: '#EF233C',
    headDark: '#B91C1C',
    bodyLight: '#EF233C',
    bodyDark: '#991B1B',
    belly: '#EF233C',
    iris: '#38BDF8',
    stroke: '#6B0F1A',
    eyelid: '#EF233C',
    feet: '#F59E0B',
    blush: '#FDA4AF',
    eyeY: 88,
    eyeDx: 24,
  },
  pinguino: {
    headLight: '#2B4C7E',
    headMid: '#1E3A5F',
    headDark: '#172554',
    bodyLight: '#1E3A5F',
    bodyDark: '#0F172A',
    belly: '#F8FAFC',
    iris: '#F59E0B',
    stroke: '#0B132B',
    eyelid: '#1E3A5F',
    feet: '#FB923C',
    blush: '#FDA4AF',
    eyeY: 90,
    eyeDx: 23,
  },
  rinoceronte: {
    headLight: '#4DD8EB',
    headMid: '#22B8CF',
    headDark: '#0891B2',
    bodyLight: '#22B8CF',
    bodyDark: '#0E7490',
    belly: '#A5F3FC',
    iris: '#FBBF24',
    stroke: '#155E75',
    eyelid: '#22B8CF',
    feet: '#0E7490',
    blush: '#F9A8D4',
    eyeY: 88,
    eyeDx: 25,
  },
  lemur: {
    headLight: '#D1D5DB',
    headMid: '#9CA3AF',
    headDark: '#6B7280',
    bodyLight: '#9CA3AF',
    bodyDark: '#4B5563',
    belly: '#F8FAFC',
    iris: '#FACC15',
    stroke: '#1F2937',
    eyelid: '#1F2937',
    feet: '#374151',
    blush: '#FDA4AF',
    eyeY: 90,
    eyeDx: 24,
  },
  panda_rojo: {
    headLight: '#FB923C',
    headMid: '#EA580C',
    headDark: '#C2410C',
    bodyLight: '#EA580C',
    bodyDark: '#9A3412',
    belly: '#451A03',
    iris: '#84CC16',
    stroke: '#431407',
    eyelid: '#EA580C',
    feet: '#451A03',
    blush: '#FCA5A5',
    eyeY: 90,
    eyeDx: 24,
  },
  camaleon: {
    headLight: '#F87171',
    headMid: '#EF4444',
    headDark: '#DC2626',
    bodyLight: '#38BDF8',
    bodyDark: '#0369A1',
    belly: '#7DD3FC',
    iris: '#FACC15',
    stroke: '#0C4A6E',
    eyelid: '#EF4444',
    feet: '#0284C7',
    blush: '#FDA4AF',
    eyeY: 88,
    eyeDx: 25,
  },
  mono: {
    headLight: '#F5B041',
    headMid: '#D98A2B',
    headDark: '#B45309',
    bodyLight: '#D98A2B',
    bodyDark: '#92400E',
    belly: '#5C2D0C',
    iris: '#A3E635',
    stroke: '#451A03',
    eyelid: '#D98A2B',
    feet: '#FDE68A',
    blush: '#FCA5A5',
    eyeY: 90,
    eyeDx: 23,
  },
  rana: {
    headLight: '#4ADE80',
    headMid: '#22C55E',
    headDark: '#16A34A',
    bodyLight: '#22C55E',
    bodyDark: '#15803D',
    belly: '#FEF08A',
    iris: '#F59E0B',
    stroke: '#14532D',
    eyelid: '#22C55E',
    feet: '#16A34A',
    blush: '#FDA4AF',
    eyeY: 66,
    eyeDx: 25,
  },
};

export function Mascot({
  species = 'guacamayo',
  state = 'idle',
  size = 180,
  flip = false,
  reducedMotion = false,
  className = '',
}: MascotProps) {
  const uid = useId().replace(/:/g, '');
  const cfg = SPECIES_CONFIG[species] || SPECIES_CONFIG.guacamayo;

  const isTalk = state === 'talk';
  const isPoint = state === 'point';
  const isSurprised = state === 'surprised';
  const isSad = state === 'sad';
  const isCheer = state === 'cheer' || state === 'streak';
  const isStreak = state === 'streak';
  const isWave = state === 'wave';
  const isEncourage = state === 'encourage';
  const isThink = state === 'think';

  const lx = 110 - cfg.eyeDx;
  const rx = 110 + cfg.eyeDx;
  const ey = cfg.eyeY;

  const pupilOffset = isThink
    ? { x: 3, y: -3.2 }
    : isPoint
      ? { x: 3.5, y: 0.4 }
      : isSad
        ? { x: 0, y: 2.2 }
        : { x: 0.6, y: 0 };

  const pupilR = isSurprised ? 7.2 : 9.6;

  // --- Cola trasera según especie ---
  const renderTail = () => {
    switch (species) {
      case 'guacamayo':
        return (
          <g className="plush-tail">
            <path
              d="M78 164 C52 166, 32 180, 24 196 C40 194, 58 186, 78 176 Z"
              fill="#2563EB"
              stroke={cfg.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M76 158 C52 154, 34 162, 22 174 C40 176, 58 172, 76 168 Z"
              fill="#FACC15"
              stroke={cfg.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M78 154 C56 146, 42 146, 30 156 C46 162, 62 162, 78 162 Z"
              fill="#EF233C"
              stroke={cfg.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        );
      case 'lemur':
        return (
          <g className="plush-tail">
            <path
              d="M76 168 C48 174, 24 156, 26 126 C28 106, 44 96, 52 104 C58 110, 46 122, 46 134 C46 148, 60 156, 78 156 Z"
              fill="#E5E7EB"
              stroke={cfg.stroke}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M56 156 L62 169" stroke="#1F2937" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M38 152 L48 162" stroke="#1F2937" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M27 136 L44 139" stroke="#1F2937" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M31 116 L47 121" stroke="#1F2937" strokeWidth="6.5" strokeLinecap="round" />
          </g>
        );
      case 'panda_rojo':
        return (
          <g className="plush-tail">
            <path
              d="M76 166 C44 176, 22 154, 28 128 C33 108, 52 104, 62 118 C69 128, 62 148, 78 154 Z"
              fill="#EA580C"
              stroke={cfg.stroke}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M54 156 Q56 166 52 172" stroke="#451A03" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M35 144 Q42 152 49 148" stroke="#451A03" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M34 124 Q44 130 55 126" stroke="#451A03" strokeWidth="6" strokeLinecap="round" fill="none" />
          </g>
        );
      case 'camaleon':
        return (
          <g className="plush-tail">
            <path
              d="M76 168 C52 176, 30 164, 30 144 C30 128, 46 122, 54 132 C60 139, 52 149, 44 146"
              fill="none"
              stroke="#DC2626"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M76 168 C52 176, 30 164, 30 144 C30 128, 46 122, 54 132 C60 139, 52 149, 44 146"
              fill="none"
              stroke="#EF4444"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </g>
        );
      case 'mono':
        return (
          <g className="plush-tail">
            <path
              d="M76 168 C48 176, 24 154, 28 124 C31 106, 46 100, 52 108 C57 115, 44 124, 46 138 C48 150, 62 158, 78 156 Z"
              fill="#D98A2B"
              stroke={cfg.stroke}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M56 157 L61 170" stroke="#5C2D0C" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M38 151 L48 161" stroke="#5C2D0C" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M29 134 L45 137" stroke="#5C2D0C" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M34 115 L48 120" stroke="#5C2D0C" strokeWidth="6.5" strokeLinecap="round" />
          </g>
        );
      case 'rinoceronte':
        return (
          <g className="plush-tail">
            <path
              d="M76 166 C62 168, 52 164, 48 156 C54 156, 64 158, 76 158 Z"
              fill="#0891B2"
              stroke={cfg.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        );
      case 'pinguino':
        return (
          <g className="plush-tail">
            <path
              d="M76 166 C60 168, 50 164, 46 156 C54 156, 64 158, 76 158 Z"
              fill="#172554"
              stroke={cfg.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        );
      default:
        return null;
    }
  };

  // --- Orejas / crestas detrás o encima de la cabeza ---
  const renderTopFeatures = () => {
    switch (species) {
      case 'guacamayo':
        return (
          <g>
            {/* Penacho rojo peluchito */}
            <path
              d="M100 36 C96 22, 108 18, 110 30 C114 16, 126 22, 120 36 Z"
              fill="#EF233C"
              stroke={cfg.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        );
      case 'pinguino':
        return (
          <g>
            {/* Penachos amarillos de pingüino saltarrocas */}
            <path
              d="M84 48 C66 36, 52 24, 46 28 C54 38, 60 44, 52 48 C64 52, 76 54, 86 56 Z"
              fill="#FDE047"
              stroke="#B45309"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M136 48 C154 36, 168 24, 174 28 C166 38, 160 44, 168 48 C156 52, 144 54, 134 56 Z"
              fill="#FDE047"
              stroke="#B45309"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
        );
      case 'rinoceronte':
        return (
          <g>
            <ellipse cx="66" cy="52" rx="13" ry="15" transform="rotate(-24 66 52)" fill="#22B8CF" stroke={cfg.stroke} strokeWidth="2.4" />
            <ellipse cx="66" cy="53" rx="7" ry="9" transform="rotate(-24 66 53)" fill="#A5F3FC" />
            <ellipse cx="154" cy="52" rx="13" ry="15" transform="rotate(24 154 52)" fill="#22B8CF" stroke={cfg.stroke} strokeWidth="2.4" />
            <ellipse cx="154" cy="53" rx="7" ry="9" transform="rotate(24 154 53)" fill="#A5F3FC" />
          </g>
        );
      case 'lemur':
        return (
          <g>
            <ellipse cx="64" cy="52" rx="15" ry="16" transform="rotate(-22 64 52)" fill="#1F2937" stroke={cfg.stroke} strokeWidth="2.4" />
            <ellipse cx="65" cy="54" rx="8" ry="9" transform="rotate(-22 65 54)" fill="#9CA3AF" />
            <ellipse cx="156" cy="52" rx="15" ry="16" transform="rotate(22 156 52)" fill="#1F2937" stroke={cfg.stroke} strokeWidth="2.4" />
            <ellipse cx="155" cy="54" rx="8" ry="9" transform="rotate(22 155 54)" fill="#9CA3AF" />
          </g>
        );
      case 'panda_rojo':
        return (
          <g>
            <path d="M58 64 C52 38, 66 28, 86 44 Z" fill="#FFFBEB" stroke={cfg.stroke} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M64 58 C61 44, 69 38, 80 47 Z" fill="#451A03" />
            <path d="M162 64 C168 38, 154 28, 134 44 Z" fill="#FFFBEB" stroke={cfg.stroke} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M156 58 C159 44, 151 38, 140 47 Z" fill="#451A03" />
          </g>
        );
      case 'camaleon':
        return (
          <g>
            {/* Cresta redondeada roja con borde turquesa */}
            <path
              d="M84 42 C92 18, 128 18, 136 42 C122 36, 98 36, 84 42 Z"
              fill="#EF4444"
              stroke="#0284C7"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </g>
        );
      case 'mono':
        return (
          <g>
            <circle cx="56" cy="78" r="16" fill="#D98A2B" stroke={cfg.stroke} strokeWidth="2.4" />
            <circle cx="56" cy="78" r="9" fill="#FBCFE8" />
            <circle cx="164" cy="78" r="16" fill="#D98A2B" stroke={cfg.stroke} strokeWidth="2.4" />
            <circle cx="164" cy="78" r="9" fill="#FBCFE8" />
          </g>
        );
      case 'rana':
        return (
          <g>
            {/* Bultos oculares altos característicos de rana */}
            <circle cx={lx} cy={ey} r="23" fill={`url(#${uid}-head)`} stroke={cfg.stroke} strokeWidth="2.5" />
            <circle cx={rx} cy={ey} r="23" fill={`url(#${uid}-head)`} stroke={cfg.stroke} strokeWidth="2.5" />
          </g>
        );
      default:
        return null;
    }
  };

  // --- Máscara facial específica de cada especie ---
  const renderFaceMask = () => {
    switch (species) {
      case 'guacamayo':
        return (
          <path
            d="M110 70 C96 58, 66 64, 66 90 C66 112, 90 122, 110 116 C130 122, 154 112, 154 90 C154 64, 124 58, 110 70 Z"
            fill="#FFFFFF"
          />
        );
      case 'pinguino':
        return (
          <path
            d="M110 72 C98 58, 68 64, 68 92 C68 118, 86 130, 110 130 C134 130, 152 118, 152 92 C152 64, 122 58, 110 72 Z"
            fill="#F8FAFC"
          />
        );
      case 'lemur':
        return (
          <g>
            <ellipse cx="110" cy="96" rx="44" ry="34" fill="#F8FAFC" />
            {/* Parches negros alrededor de los ojos */}
            <ellipse cx={lx} cy={ey} rx="21" ry="18" transform={`rotate(-12 ${lx} ${ey})`} fill="#1F2937" />
            <ellipse cx={rx} cy={ey} rx="21" ry="18" transform={`rotate(12 ${rx} ${ey})`} fill="#1F2937" />
          </g>
        );
      case 'panda_rojo':
        return (
          <g>
            {/* Cejas blancas y hocico/mejillas blancas */}
            <ellipse cx={lx} cy="64" rx="10" ry="5" transform={`rotate(-12 ${lx} 64)`} fill="#FFFBEB" />
            <ellipse cx={rx} cy="64" rx="10" ry="5" transform={`rotate(12 ${rx} 64)`} fill="#FFFBEB" />
            <ellipse cx="110" cy="112" rx="28" ry="18" fill="#FFFBEB" />
            <path d="M74 106 Q84 118 96 116" stroke="#7C2D12" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.65" />
            <path d="M146 106 Q136 118 124 116" stroke="#7C2D12" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.65" />
          </g>
        );
      case 'mono':
        return (
          <g>
            {/* Mechón marrón en V en la frente */}
            <path d="M84 44 Q110 38 136 44 L110 68 Z" fill="#5C2D0C" />
            {/* Máscara facial crema */}
            <path
              d="M110 72 C96 62, 68 68, 68 94 C68 118, 86 128, 110 128 C134 128, 152 118, 152 94 C152 68, 124 62, 110 72 Z"
              fill="#FDE8CD"
            />
          </g>
        );
      case 'rinoceronte':
        return (
          <ellipse cx="110" cy="112" rx="26" ry="16" fill="#67E8F9" opacity="0.6" />
        );
      default:
        return null;
    }
  };

  // --- Nariz / Pico / Boca expresiva según estado ---
  const renderMouthAndNose = () => {
    const isBird = species === 'guacamayo' || species === 'pinguino';

    if (isBird) {
      const beakTop = species === 'guacamayo' ? '#334155' : '#FB923C';
      const beakBot = species === 'guacamayo' ? '#F59E0B' : '#EA580C';
      const openWide = isTalk || isSurprised || isCheer;

      return (
        <g>
          {openWide && (
            <ellipse
              cx="110"
              cy="115"
              rx={isSurprised ? 9 : 11}
              ry={isSurprised ? 9 : 7}
              fill="#BE123C"
              className={isTalk ? 'plush-mouth-talk' : ''}
            />
          )}
          {/* Parte inferior del pico */}
          <path
            d={
              isSad
                ? 'M100 114 Q110 109 120 114 Q110 118 100 114 Z'
                : openWide
                  ? 'M98 112 Q110 126 122 112 Q110 116 98 112 Z'
                  : 'M99 112 Q110 121 121 112 Q110 115 99 112 Z'
            }
            fill={beakBot}
            stroke={cfg.stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Parte superior del pico */}
          <path
            d={
              species === 'guacamayo'
                ? 'M97 110 C100 96, 120 96, 123 110 C116 115, 104 115, 97 110 Z'
                : 'M98 110 C103 100, 117 100, 122 110 C115 113, 105 113, 98 110 Z'
            }
            fill={beakTop}
            stroke={cfg.stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M105 104 Q110 101 115 104" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.65" />
        </g>
      );
    }

    // Mamíferos y reptiles (rinoceronte, lemur, panda_rojo, camaleon, mono, rana)
    return (
      <g>
        {/* Cuerno suave del rinoceronte */}
        {species === 'rinoceronte' && (
          <path
            d="M100 109 C101 99, 106 90, 113 79 C114 90, 117 100, 120 109 C114 112, 106 112, 100 109 Z"
            fill="#FEF08A"
            stroke="#B45309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}

        {/* Naricita de peluche (lemur, panda_rojo, mono) */}
        {(species === 'lemur' || species === 'panda_rojo' || species === 'mono') && (
          <ellipse cx="110" cy="106" rx="6.5" ry="4.5" fill="#1F2937" />
        )}

        {/* Boca por estado */}
        {isSurprised ? (
          <ellipse cx="110" cy="117" rx="7.5" ry="8.5" fill="#BE123C" stroke={cfg.stroke} strokeWidth="2" />
        ) : isTalk ? (
          <ellipse
            cx="110"
            cy="117"
            rx="10.5"
            ry="7.5"
            fill="#BE123C"
            stroke={cfg.stroke}
            strokeWidth="2"
            className="plush-mouth-talk"
          />
        ) : isCheer ? (
          <g>
            <path d="M96 112 Q110 128 124 112 Z" fill="#BE123C" stroke={cfg.stroke} strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="110" cy="119" rx="6" ry="2.8" fill="#FDA4AF" />
          </g>
        ) : isSad ? (
          <path
            d="M99 120 Q110 112 121 120"
            stroke={cfg.stroke}
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        ) : isThink ? (
          <path
            d="M103 117 Q111 114 118 117"
            stroke={cfg.stroke}
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          /* Sonrisa feliz estándar (más ancha en rana y camaleón) */
          <path
            d={
              species === 'rana' || species === 'camaleon'
                ? 'M90 111 Q110 124 130 111'
                : 'M99 113 Q110 122 121 113'
            }
            stroke={cfg.stroke}
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </g>
    );
  };

  // --- Brazos / Alas rechonchas ---
  const renderLeftLimb = () => {
    const limbStyle = {
      transform: isSad
        ? 'rotate(-16deg) translate(2px, 6px)'
        : isSurprised
          ? 'rotate(38deg) translate(-4px, -6px)'
          : undefined,
    };

    if (species === 'guacamayo') {
      return (
        <g className="plush-arm-l" style={limbStyle}>
          <path
            d="M72 136 C48 138, 38 158, 48 172 C56 176, 66 170, 74 160 Z"
            fill="#EF233C"
            stroke={cfg.stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Puntas de plumas azul y amarillo */}
          <path d="M46 156 C44 165, 48 172, 56 172 C58 166, 56 160, 52 156 Z" fill="#2563EB" />
          <path d="M52 148 C50 154, 52 160, 58 162 C61 157, 60 151, 56 148 Z" fill="#FACC15" />
        </g>
      );
    }

    const limbFill =
      species === 'panda_rojo'
        ? '#451A03'
        : species === 'pinguino'
          ? '#1E3A5F'
          : cfg.bodyLight;

    return (
      <g className="plush-arm-l" style={limbStyle}>
        <ellipse
          cx="58"
          cy="154"
          rx="18"
          ry="11"
          transform="rotate(-26 58 154)"
          fill={limbFill}
          stroke={cfg.stroke}
          strokeWidth="2.4"
        />
      </g>
    );
  };

  const renderRightLimb = () => {
    const limbStyle = {
      transform: isSad
        ? 'rotate(16deg) translate(-2px, 6px)'
        : isSurprised
          ? 'rotate(-38deg) translate(4px, -6px)'
          : undefined,
    };

    const limbFill =
      species === 'panda_rojo'
        ? '#451A03'
        : species === 'pinguino'
          ? '#1E3A5F'
          : species === 'guacamayo'
            ? '#EF233C'
            : cfg.bodyLight;

    if (isPoint) {
      return (
        <g className="plush-arm-r">
          <path
            d="M144 140 C164 132, 180 132, 190 138 C182 148, 168 154, 146 154 Z"
            fill={limbFill}
            stroke={cfg.stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {species === 'guacamayo' && (
            <path d="M174 134 C182 134, 188 136, 190 138 C184 144, 178 146, 172 146 Z" fill="#2563EB" />
          )}
        </g>
      );
    }

    if (isThink) {
      return (
        <g className="plush-arm-r">
          <ellipse
            cx="134"
            cy="132"
            rx="15"
            ry="10"
            transform="rotate(-38 134 132)"
            fill={limbFill}
            stroke={cfg.stroke}
            strokeWidth="2.4"
          />
        </g>
      );
    }

    if (species === 'guacamayo') {
      return (
        <g className="plush-arm-r" style={limbStyle}>
          <path
            d="M148 136 C172 138, 182 158, 172 172 C164 176, 154 170, 146 160 Z"
            fill="#EF233C"
            stroke={cfg.stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M174 156 C176 165, 172 172, 164 172 C162 166, 164 160, 168 156 Z" fill="#2563EB" />
          <path d="M168 148 C170 154, 168 160, 162 162 C159 157, 160 151, 164 148 Z" fill="#FACC15" />
        </g>
      );
    }

    return (
      <g className="plush-arm-r" style={limbStyle}>
        <ellipse
          cx="162"
          cy="154"
          rx="18"
          ry="11"
          transform="rotate(26 162 154)"
          fill={limbFill}
          stroke={cfg.stroke}
          strokeWidth="2.4"
        />
      </g>
    );
  };

  return (
    <div
      className={`inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${species} (${state})`}
    >
      <svg
        viewBox="0 0 220 220"
        width={size}
        height={size}
        className={`plush-svg plush-state-${state} ${
          reducedMotion ? 'plush-reduced' : ''
        }`}
        style={{ transform: flip ? 'scaleX(-1)' : undefined }}
      >
        <defs>
          {/* Sombreado radial suave de peluche para la cabeza */}
          <radialGradient id={`${uid}-head`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor={cfg.headLight} />
            <stop offset="58%" stopColor={cfg.headMid} />
            <stop offset="100%" stopColor={cfg.headDark} />
          </radialGradient>

          {/* Sombreado radial suave de peluche para el cuerpo */}
          <radialGradient id={`${uid}-body`} cx="40%" cy="30%" r="70%">
            <stop offset="0%" stopColor={cfg.bodyLight} />
            <stop offset="100%" stopColor={cfg.bodyDark} />
          </radialGradient>

          {/* Sombra de suelo */}
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#020617" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0" />
          </radialGradient>

          {/* ClipPaths únicos por instancia para ambos ojos */}
          <clipPath id={`${uid}-eye-l`}>
            <circle cx={lx} cy={ey} r="15.5" />
          </clipPath>
          <clipPath id={`${uid}-eye-r`}>
            <circle cx={rx} cy={ey} r="15.5" />
          </clipPath>
        </defs>

        {/* Aura dorada detrás en estado de racha */}
        {isStreak && (
          <g className="plush-streak-aura" aria-hidden="true">
            <circle cx="110" cy="118" r="78" fill="#F59E0B" opacity="0.22" />
            <circle cx="110" cy="118" r="62" fill="#FBBF24" opacity="0.24" />
          </g>
        )}

        {/* Sombra en el suelo */}
        <ellipse
          cx="110"
          cy="202"
          rx="44"
          ry="7.5"
          fill={`url(#${uid}-shadow)`}
          className="plush-shadow"
        />

        <g className="plush-whole">
          {/* 1. COLA */}
          {renderTail()}

          {/* 2. PIES RECHONCHOS DE PELUCHE */}
          <g>
            <ellipse cx="90" cy="191" rx="15" ry="9" fill={cfg.feet} stroke={cfg.stroke} strokeWidth="2.2" />
            <ellipse cx="130" cy="191" rx="15" ry="9" fill={cfg.feet} stroke={cfg.stroke} strokeWidth="2.2" />
          </g>

          {/* 3. BRAZO / ALA IZQUIERDA */}
          {renderLeftLimb()}

          {/* 4. CUERPO COMPACTO Y RECHONCHO (~42% altura) */}
          <g>
            <ellipse
              cx="110"
              cy="158"
              rx="39"
              ry="34"
              fill={`url(#${uid}-body)`}
              stroke={cfg.stroke}
              strokeWidth="2.6"
            />
            {/* Barriguita de peluche */}
            {species !== 'guacamayo' && (
              <ellipse
                cx="110"
                cy={species === 'mono' ? 168 : 161}
                rx={species === 'mono' ? 35 : 26}
                ry={species === 'mono' ? 22 : 24}
                fill={cfg.belly}
              />
            )}
          </g>

          {/* 5. OREJAS / CRESTAS / BULTOS OCULARES */}
          {renderTopFeatures()}

          {/* 6. CABEZA GRANDE Y REDONDA (~58% altura) */}
          <g>
            <ellipse
              cx="110"
              cy="88"
              rx="53"
              ry="48"
              fill={`url(#${uid}-head)`}
              stroke={cfg.stroke}
              strokeWidth="2.6"
            />
            {/* Máscara facial de la especie */}
            {renderFaceMask()}

            {/* Rubor adorable */}
            <ellipse cx="73" cy="108" rx="7.5" ry="4.2" fill={cfg.blush} opacity={isCheer ? 0.65 : isSad ? 0.18 : 0.42} />
            <ellipse cx="147" cy="108" rx="7.5" ry="4.2" fill={cfg.blush} opacity={isCheer ? 0.65 : isSad ? 0.18 : 0.42} />
          </g>

          {/* 7. OJOS ENORMES Y BRILLANTES DE PELUCHE (con aro de iris de color + doble reflejo) */}
          <g>
            {isCheer ? (
              <g stroke={species === 'lemur' ? '#F8FAFC' : cfg.stroke} strokeWidth="4.4" strokeLinecap="round" fill="none">
                <path d={`M${lx - 11} ${ey + 2} Q${lx} ${ey - 12} ${lx + 11} ${ey + 2}`} />
                <path d={`M${rx - 11} ${ey + 2} Q${rx} ${ey - 12} ${rx + 11} ${ey + 2}`} />
              </g>
            ) : (
              <>
                {/* OJO IZQUIERDO */}
                <g>
                  <circle cx={lx} cy={ey} r="15.5" fill="#0F172A" />
                  <g clipPath={`url(#${uid}-eye-l)`}>
                    {/* Aro de iris vibrante */}
                    <circle cx={lx + pupilOffset.x * 0.4} cy={ey + pupilOffset.y * 0.4} r="13.8" fill={cfg.iris} />
                    {/* Pupila gigante brillante */}
                    <circle cx={lx + pupilOffset.x} cy={ey + pupilOffset.y} r={pupilR} fill="#090D16" />
                    {/* Doble reflejo blanco nítido */}
                    <circle cx={lx - 4.2 + pupilOffset.x * 0.5} cy={ey - 4.8 + pupilOffset.y * 0.5} r="4.2" fill="#FFFFFF" />
                    <circle cx={lx + 4.4 + pupilOffset.x * 0.5} cy={ey + 4.2 + pupilOffset.y * 0.5} r="2.0" fill="#FFFFFF" />
                    {/* Párpado para parpadeo o tristeza */}
                    <rect
                      x={lx - 18}
                      y={ey - 18}
                      width="36"
                      height="36"
                      fill={cfg.eyelid}
                      className={isSad ? '' : 'plush-eyelid plush-eyelid-blink'}
                      style={isSad ? { transform: 'translateY(-24px)' } : undefined}
                    />
                  </g>
                  <circle cx={lx} cy={ey} r="15.5" fill="none" stroke={cfg.stroke} strokeWidth="1.8" />
                </g>

                {/* OJO DERECHO (guiño cálido en encourage) */}
                {isEncourage ? (
                  <path
                    d={`M${rx - 11} ${ey + 2} Q${rx} ${ey - 10} ${rx + 11} ${ey + 2}`}
                    stroke={species === 'lemur' ? '#F8FAFC' : cfg.stroke}
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                ) : (
                  <g>
                    <circle cx={rx} cy={ey} r="15.5" fill="#0F172A" />
                    <g clipPath={`url(#${uid}-eye-r)`}>
                      <circle cx={rx + pupilOffset.x * 0.4} cy={ey + pupilOffset.y * 0.4} r="13.8" fill={cfg.iris} />
                      <circle cx={rx + pupilOffset.x} cy={ey + pupilOffset.y} r={pupilR} fill="#090D16" />
                      <circle cx={rx - 4.2 + pupilOffset.x * 0.5} cy={ey - 4.8 + pupilOffset.y * 0.5} r="4.2" fill="#FFFFFF" />
                      <circle cx={rx + 4.4 + pupilOffset.x * 0.5} cy={ey + 4.2 + pupilOffset.y * 0.5} r="2.0" fill="#FFFFFF" />
                      <rect
                        x={rx - 18}
                        y={ey - 18}
                        width="36"
                        height="36"
                        fill={cfg.eyelid}
                        className={isSad ? '' : 'plush-eyelid plush-eyelid-blink'}
                        style={isSad ? { transform: 'translateY(-24px)' } : undefined}
                      />
                    </g>
                    <circle cx={rx} cy={ey} r="15.5" fill="none" stroke={cfg.stroke} strokeWidth="1.8" />
                  </g>
                )}
              </>
            )}

            {/* Cejas expresivas para estados emocionales */}
            {(isSad || isSurprised || isThink) && (
              <g stroke={species === 'lemur' ? '#F8FAFC' : cfg.stroke} strokeWidth="3.2" strokeLinecap="round" fill="none">
                {isSad && (
                  <>
                    <path d={`M${lx - 11} ${ey - 15} Q${lx} ${ey - 18} ${lx + 9} ${ey - 22}`} />
                    <path d={`M${rx - 9} ${ey - 22} Q${rx} ${ey - 18} ${rx + 11} ${ey - 15}`} />
                  </>
                )}
                {isSurprised && (
                  <>
                    <path d={`M${lx - 10} ${ey - 22} Q${lx} ${ey - 28} ${lx + 10} ${ey - 22}`} />
                    <path d={`M${rx - 10} ${ey - 22} Q${rx} ${ey - 28} ${rx + 10} ${ey - 22}`} />
                  </>
                )}
                {isThink && (
                  <>
                    <path d={`M${lx - 10} ${ey - 19} Q${lx} ${ey - 20} ${lx + 10} ${ey - 17}`} />
                    <path d={`M${rx - 10} ${ey - 21} Q${rx} ${ey - 27} ${rx + 10} ${ey - 21}`} />
                  </>
                )}
              </g>
            )}
          </g>

          {/* 8. NARIZ / PICO / BOCA */}
          {renderMouthAndNose()}

          {/* 9. BRAZO / ALA DERECHA */}
          {renderRightLimb()}

          {/* 10. EFECTOS ANIMADOS POR ESTADO */}
          {isPoint && (
            <path
              className="plush-spark"
              d="M194 128 L196.5 133.5 L202 136 L196.5 138.5 L194 144 L191.5 138.5 L186 136 L191.5 133.5 Z"
              fill="#FBBF24"
            />
          )}

          {isSurprised && (
            <g className="plush-spark">
              <path d="M168 20 L165 40" stroke="#FBBF24" strokeWidth="5.2" strokeLinecap="round" />
              <circle cx="164.5" cy="48" r="3.2" fill="#FBBF24" />
              <path d="M50 38 L38 28 M42 58 L28 54" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          )}

          {isSad && (
            <g>
              <path
                className="plush-tear-l"
                d={`M${lx - 7} ${ey + 13} C${lx - 7} ${ey + 13}, ${lx - 11} ${ey + 19}, ${lx - 11} ${ey + 22} C${lx - 11} ${ey + 24.5}, ${lx - 9.2} ${ey + 26}, ${lx - 7} ${ey + 26} C${lx - 4.8} ${ey + 26}, ${lx - 3} ${ey + 24.5}, ${lx - 3} ${ey + 22} C${lx - 3} ${ey + 19}, ${lx - 7} ${ey + 13}, ${lx - 7} ${ey + 13} Z`}
                fill="#7DD3FC"
                stroke="#0284C7"
                strokeWidth="1.2"
              />
              <path
                className="plush-tear-r"
                d={`M${rx + 7} ${ey + 13} C${rx + 7} ${ey + 13}, ${rx + 3} ${ey + 19}, ${rx + 3} ${ey + 22} C${rx + 3} ${ey + 24.5}, ${rx + 4.8} ${ey + 26}, ${rx + 7} ${ey + 26} C${rx + 9.2} ${ey + 26}, ${rx + 11} ${ey + 24.5}, ${rx + 11} ${ey + 22} C${rx + 11} ${ey + 19}, ${rx + 7} ${ey + 13}, ${rx + 7} ${ey + 13} Z`}
                fill="#7DD3FC"
                stroke="#0284C7"
                strokeWidth="1.2"
              />
            </g>
          )}

          {isCheer && (
            <g>
              <path
                className="plush-star-1"
                d="M36 38 L39.5 46.5 L48 50 L39.5 53.5 L36 62 L32.5 53.5 L24 50 L32.5 46.5 Z"
                fill="#FBBF24"
              />
              <path
                className="plush-star-2"
                d="M184 36 L187.5 44.5 L196 48 L187.5 51.5 L184 60 L180.5 51.5 L172 48 L180.5 44.5 Z"
                fill="#38BDF8"
              />
              <path
                className="plush-star-3"
                d="M176 94 L178.5 100.5 L185 103 L178.5 105.5 L176 112 L173.5 105.5 L167 103 L173.5 100.5 Z"
                fill="#F472B6"
              />
            </g>
          )}

          {isWave && (
            <g className="plush-spark">
              <path d="M180 96 C192 98, 198 108, 194 120" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <path d="M190 88 C204 92, 210 106, 206 122" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" fill="none" />
            </g>
          )}

          {isEncourage && (
            <g className="plush-star-1">
              <path
                d="M178 44 C178 36, 190 36, 190 44 C190 52, 178 58, 178 58 C178 58, 166 52, 166 44 C166 36, 178 36, 178 44 Z"
                fill="#34D399"
              />
            </g>
          )}

          {isStreak && (
            <g className="plush-streak-flame">
              <path
                d="M110 10 C118 22, 126 26, 122 38 C119 46, 101 46, 98 38 C94 26, 102 22, 110 10 Z"
                fill="#F97316"
              />
              <path
                d="M110 20 C114 27, 118 30, 116 37 C114 42, 106 42, 104 37 C102 30, 106 27, 110 20 Z"
                fill="#FDE047"
              />
            </g>
          )}

          {isThink && (
            <g className="plush-think-fx">
              <circle cx="158" cy="60" r="3" fill="#38BDF8" />
              <circle cx="165" cy="51" r="4.5" fill="#38BDF8" />
              <path
                d="M168 32 C168 23, 182 22, 182 31 C182 36.5, 175 37.5, 175 43"
                stroke="#FBBF24"
                strokeWidth="4.2"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="175" cy="50" r="2.6" fill="#FBBF24" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
