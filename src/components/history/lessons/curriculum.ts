// Temario del curso de historia del mundo: de los primeros humanos a hoy, todas las regiones.
// Una clase está disponible cuando existe public/history/lessons/<id>.json (lo genera history:lessons).
import type { Text } from '../../../lib/i18n';
// Clases automáticas montadas desde Wikipedia y Wikidata (lo genera `npm run history:lessons build`).
import atlas from './atlas.json';

export interface LessonRef { id: string; title: Text; region: Text }
export interface Unit { id: string; title: Text; period: Text; lessons: LessonRef[] }

const L = (id: string, es: string, en: string, res: string, ren: string): LessonRef => ({ id, title: { es, en }, region: { es: res, en: ren } });

export const CURRICULUM: Unit[] = [
  {
    id: 'u1', title: { es: 'Prehistoria', en: 'Prehistory' }, period: { es: 'hasta el 3500 a. C.', en: 'to 3500 BC' },
    lessons: [
      L('01-africa-al-mundo', 'De África al mundo', 'Out of Africa', 'Todo el planeta', 'The whole planet'),
      L('02-neolitico', 'La revolución neolítica', 'The Neolithic Revolution', 'Creciente Fértil, China, América', 'Fertile Crescent, China, Americas'),
      L('03-arte-megalitos', 'Pintores de cuevas y constructores de megalitos', 'Cave painters and megalith builders', 'Europa', 'Europe'),
    ],
  },
  {
    id: 'u2', title: { es: 'Las primeras civilizaciones', en: 'The first civilizations' }, period: { es: '3500–1000 a. C.', en: '3500–1000 BC' },
    lessons: [
      L('04-mesopotamia', 'Mesopotamia: ciudades y escritura', 'Mesopotamia: cities and writing', 'Oriente Próximo', 'Near East'),
      L('05-egipto', 'El Egipto de los faraones', 'The Egypt of the pharaohs', 'Valle del Nilo', 'Nile Valley'),
      L('06-indo', 'La civilización del valle del Indo', 'The Indus Valley Civilization', 'Sur de Asia', 'South Asia'),
      L('07-china-shang', 'China: las dinastías Shang y Zhou', 'China: the Shang and Zhou dynasties', 'Asia oriental', 'East Asia'),
      L('08-minoicos', 'Minoicos y micénicos', 'Minoans and Mycenaeans', 'Egeo', 'Aegean'),
      L('09-caral-olmecas', 'Caral y los olmecas: las primeras ciudades de América', 'Caral and the Olmecs: the first cities of the Americas', 'América', 'Americas'),
    ],
  },
  {
    id: 'u3', title: { es: 'La Antigüedad', en: 'Antiquity' }, period: { es: '1000 a. C.–500 d. C.', en: '1000 BC–AD 500' },
    lessons: [
      L('10-fenicios', 'Fenicios: los marinos del Mediterráneo', 'Phoenicians: sailors of the Mediterranean', 'Mediterráneo', 'Mediterranean'),
      L('11-persia', 'El Imperio persa', 'The Persian Empire', 'Irán y Oriente Próximo', 'Iran and the Near East'),
      L('12-grecia', 'La Grecia clásica', 'Classical Greece', 'Grecia', 'Greece'),
      L('13-alejandro', 'Alejandro Magno', 'Alexander the Great', 'De Grecia a la India', 'From Greece to India'),
      L('14-maurya', 'India: Maurya y Ashoka', 'India: the Mauryas and Ashoka', 'Sur de Asia', 'South Asia'),
      L('15-qin-han', 'China unificada: Qin, Han y la Ruta de la Seda', 'China unified: Qin, Han and the Silk Road', 'Asia', 'Asia'),
      L('16-roma-republica', 'La República romana', 'The Roman Republic', 'Mediterráneo', 'Mediterranean'),
      L('17-roma-imperio', 'El Imperio romano', 'The Roman Empire', 'Europa, África, Asia', 'Europe, Africa, Asia'),
      L('18-kush-aksum', 'Kush y Aksum: reinos de África', 'Kush and Aksum: kingdoms of Africa', 'Nubia y Etiopía', 'Nubia and Ethiopia'),
      L('19-mayas', 'Mayas y Teotihuacán', 'The Maya and Teotihuacan', 'Mesoamérica', 'Mesoamerica'),
      L('20-caida-roma', 'La caída de Roma', 'The fall of Rome', 'Europa', 'Europe'),
    ],
  },
  {
    id: 'u4', title: { es: 'La Edad Media', en: 'The Middle Ages' }, period: { es: '500–1450', en: '500–1450' },
    lessons: [
      L('21-bizancio', 'Bizancio', 'Byzantium', 'Mediterráneo oriental', 'Eastern Mediterranean'),
      L('22-islam', 'El nacimiento y la expansión del islam', 'The birth and spread of Islam', 'De Arabia a la península ibérica', 'From Arabia to Iberia'),
      L('23-al-andalus', 'Al-Ándalus', 'Al-Andalus', 'Península ibérica', 'Iberian Peninsula'),
      L('24-carlomagno', 'Carlomagno y el feudalismo', 'Charlemagne and feudalism', 'Europa occidental', 'Western Europe'),
      L('25-vikingos', 'Los vikingos', 'The Vikings', 'Del Atlántico Norte a Rusia', 'From the North Atlantic to Russia'),
      L('26-tang-song', 'La China de los Tang y los Song', 'Tang and Song China', 'Asia oriental', 'East Asia'),
      L('27-japon-samurais', 'Japón: de Nara a los samuráis', 'Japan: from Nara to the samurai', 'Japón', 'Japan'),
      L('28-mali', 'Ghana, Malí y Songhai: el oro de África', 'Ghana, Mali and Songhai: the gold of Africa', 'África occidental', 'West Africa'),
      L('29-cruzadas', 'Las Cruzadas', 'The Crusades', 'Europa y Oriente Próximo', 'Europe and the Near East'),
      L('g03-gengis-kan', 'Las conquistas de Gengis Kan', 'The conquests of Genghis Khan', 'Eurasia', 'Eurasia'),
      L('31-jemeres', 'Los jemeres y el Sudeste asiático', 'The Khmer and Southeast Asia', 'Sudeste asiático', 'Southeast Asia'),
      L('32-zimbabue-swahili', 'Gran Zimbabue y la costa suajili', 'Great Zimbabwe and the Swahili coast', 'África oriental y austral', 'East and Southern Africa'),
      L('33-peste-negra', 'La peste negra', 'The Black Death', 'Eurasia', 'Eurasia'),
      L('34-aztecas-incas', 'Aztecas e incas', 'The Aztecs and the Incas', 'América', 'Americas'),
      L('35-otomanos', 'Los otomanos y la caída de Constantinopla', 'The Ottomans and the fall of Constantinople', 'Anatolia y los Balcanes', 'Anatolia and the Balkans'),
    ],
  },
  {
    id: 'u5', title: { es: 'La Edad Moderna', en: 'The Early Modern period' }, period: { es: '1450–1789', en: '1450–1789' },
    lessons: [
      L('36-renacimiento', 'El Renacimiento', 'The Renaissance', 'Italia y Europa', 'Italy and Europe'),
      L('37-exploracion', 'La era de los descubrimientos', 'The Age of Discovery', 'Océanos del mundo', 'The world\'s oceans'),
      L('38-conquista-america', 'La conquista de América', 'The conquest of the Americas', 'América', 'Americas'),
      L('39-reforma', 'La Reforma protestante', 'The Protestant Reformation', 'Europa', 'Europe'),
      L('40-imperio-espanol', 'El imperio donde no se ponía el sol', 'The empire on which the sun never set', 'España y el mundo', 'Spain and the world'),
      L('41-mogoles', 'El Imperio mogol', 'The Mughal Empire', 'India', 'India'),
      L('42-ming-qing', 'China: Ming y Qing', 'China: Ming and Qing', 'Asia oriental', 'East Asia'),
      L('43-tokugawa', 'El Japón Tokugawa', 'Tokugawa Japan', 'Japón', 'Japan'),
      L('44-trata', 'La trata atlántica de esclavos', 'The Atlantic slave trade', 'África, América y Europa', 'Africa, the Americas and Europe'),
      L('c02-revolucion-cientifica', 'Copérnico, Kepler, Galileo y Newton', 'Copernicus, Kepler, Galileo and Newton', 'Europa', 'Europe'),
      L('46-treinta-anos', 'La guerra de los Treinta Años', 'The Thirty Years\' War', 'Europa central', 'Central Europe'),
      L('47-ilustracion', 'La Ilustración', 'The Enlightenment', 'Europa', 'Europe'),
      L('48-rusia-pedro', 'La Rusia de Pedro el Grande', 'Peter the Great\'s Russia', 'Rusia', 'Russia'),
      L('49-independencia-eeuu', 'La independencia de Estados Unidos', 'American independence', 'Norteamérica', 'North America'),
    ],
  },
  {
    id: 'u6', title: { es: 'La Edad Contemporánea', en: 'The Modern era' }, period: { es: 'desde 1789', en: 'since 1789' },
    lessons: [
      L('50-revolucion-francesa', 'La Revolución francesa', 'The French Revolution', 'Francia', 'France'),
      L('51-napoleon', 'Napoleón', 'Napoleon', 'Europa', 'Europe'),
      L('52-independencias-latam', 'Las independencias de América Latina', 'Latin American independence', 'América Latina', 'Latin America'),
      L('53-revolucion-industrial', 'La Revolución industrial', 'The Industrial Revolution', 'Gran Bretaña y el mundo', 'Britain and the world'),
      L('54-nacionalismos', 'Revoluciones y nacionalismos: Italia y Alemania', 'Revolutions and nationalism: Italy and Germany', 'Europa', 'Europe'),
      L('55-opio', 'Las guerras del opio', 'The Opium Wars', 'China', 'China'),
      L('56-meiji', 'La Restauración Meiji', 'The Meiji Restoration', 'Japón', 'Japan'),
      L('57-secesion', 'La guerra de Secesión', 'The American Civil War', 'Estados Unidos', 'United States'),
      L('58-reparto-africa', 'El reparto de África', 'The Scramble for Africa', 'África', 'Africa'),
      L('59-primera-guerra', 'La Primera Guerra Mundial', 'The First World War', 'Europa y el mundo', 'Europe and the world'),
      L('60-revolucion-rusa', 'La Revolución rusa', 'The Russian Revolution', 'Rusia', 'Russia'),
      L('61-entreguerras', 'Entreguerras y la Guerra Civil española', 'The interwar years and the Spanish Civil War', 'Europa', 'Europe'),
      L('62-segunda-guerra-europa', 'La Segunda Guerra Mundial en Europa', 'The Second World War in Europe', 'Europa y norte de África', 'Europe and North Africa'),
      L('63-guerra-pacifico', 'La guerra del Pacífico', 'The Pacific War', 'Asia y el Pacífico', 'Asia and the Pacific'),
      L('64-guerra-fria', 'La Guerra Fría', 'The Cold War', 'El mundo', 'The world'),
      L('65-revolucion-china', 'La revolución china', 'The Chinese Revolution', 'China', 'China'),
      L('66-descolonizacion-asia', 'La independencia de la India y la descolonización de Asia', 'Indian independence and the decolonization of Asia', 'Asia', 'Asia'),
      L('67-descolonizacion-africa', 'La descolonización de África', 'The decolonization of Africa', 'África', 'Africa'),
      L('68-carrera-espacial', 'La carrera espacial', 'The Space Race', 'EE. UU., URSS y la Luna', 'USA, USSR and the Moon'),
      L('69-oriente-proximo', 'Oriente Próximo en el siglo XX', 'The Middle East in the 20th century', 'Oriente Próximo', 'Middle East'),
      L('70-fin-urss', 'La caída del Muro y el fin de la URSS', 'The fall of the Wall and the end of the USSR', 'Europa del Este', 'Eastern Europe'),
      L('71-mundo-global', 'El mundo globalizado', 'The globalized world', 'El mundo', 'The world'),
    ],
  },
];

const find = (id: string) => CURRICULUM.flatMap((u) => u.lessons).find((l) => l.id === id)!;

/** Curso de historia de la ciencia. */
export const SCIENCE: Unit[] = [
  {
    id: 'c-u1', title: { es: 'De la Antigüedad a la imprenta', en: 'From Antiquity to the printing press' }, period: { es: 'hasta 1500', en: 'to 1500' },
    lessons: [
      L('c01-eratostenes', 'Eratóstenes mide la Tierra', 'Eratosthenes measures the Earth', 'Alejandría', 'Alexandria'),
      L('c04-china-inventos', 'Los cuatro grandes inventos de China', 'The Four Great Inventions of China', 'China', 'China'),
      L('c05-casa-sabiduria', 'La Casa de la Sabiduría de Bagdad', 'The House of Wisdom in Baghdad', 'Mundo islámico', 'Islamic world'),
      L('c06-gutenberg', 'La imprenta de Gutenberg', 'Gutenberg\'s printing press', 'Europa', 'Europe'),
    ],
  },
  {
    id: 'c-u2', title: { es: 'La ciencia moderna', en: 'Modern science' }, period: { es: '1500–1900', en: '1500–1900' },
    lessons: [
      L('c02-revolucion-cientifica', 'Copérnico, Kepler, Galileo y Newton', 'Copernicus, Kepler, Galileo and Newton', 'Europa', 'Europe'),
      L('c07-medicina', 'De Vesalio a las vacunas', 'From Vesalius to vaccines', 'Europa', 'Europe'),
      L('c03-darwin', 'Darwin y el viaje del Beagle', 'Darwin and the voyage of the Beagle', 'Alrededor del mundo', 'Around the world'),
      L('c08-electricidad', 'Electricidad: de Volta a Edison', 'Electricity: from Volta to Edison', 'Europa y EE. UU.', 'Europe and the USA'),
    ],
  },
  {
    id: 'c-u3', title: { es: 'El siglo de la ciencia', en: 'The century of science' }, period: { es: 'desde 1900', en: 'since 1900' },
    lessons: [
      L('c09-curie', 'Marie Curie y la radiactividad', 'Marie Curie and radioactivity', 'Polonia y Francia', 'Poland and France'),
      L('c10-einstein', 'Einstein y la relatividad', 'Einstein and relativity', 'Europa', 'Europe'),
      L('c11-penicilina', 'Fleming y la penicilina', 'Fleming and penicillin', 'Londres', 'London'),
      L('c12-adn', 'La doble hélice del ADN', 'The DNA double helix', 'Cambridge', 'Cambridge'),
      find('68-carrera-espacial'),
      L('c14-internet', 'Ordenadores e internet', 'Computers and the internet', 'El mundo', 'The world'),
    ],
  },
];

/** Curso de grandes guerras y batallas. */
export const WARS: Unit[] = [
  {
    id: 'g-u1', title: { es: 'Guerras antiguas y medievales', en: 'Ancient and medieval wars' }, period: { es: 'hasta 1500', en: 'to 1500' },
    lessons: [
      L('g02-guerras-medicas', 'Guerras médicas: Maratón y Salamina', 'The Persian Wars: Marathon and Salamis', 'Grecia', 'Greece'),
      L('g01-anibal', 'Aníbal contra Roma', 'Hannibal against Rome', 'Mediterráneo', 'Mediterranean'),
      L('g03-gengis-kan', 'Las conquistas de Gengis Kan', 'The conquests of Genghis Khan', 'Eurasia', 'Eurasia'),
      L('g04-cien-anos', 'La guerra de los Cien Años', 'The Hundred Years\' War', 'Francia e Inglaterra', 'France and England'),
    ],
  },
  {
    id: 'g-u2', title: { es: 'Guerras modernas', en: 'Early modern and 19th-century wars' }, period: { es: '1500–1914', en: '1500–1914' },
    lessons: [
      L('g05-armada', 'Felipe II y la Armada Invencible', 'Philip II and the Spanish Armada', 'Atlántico', 'Atlantic'),
      find('51-napoleon'),
      find('57-secesion'),
    ],
  },
  {
    id: 'g-u3', title: { es: 'Segunda Guerra Mundial a fondo', en: 'World War II in depth' }, period: { es: '1939–1945', en: '1939–1945' },
    lessons: [
      find('62-segunda-guerra-europa'),
      L('w01-inglaterra-blitz', 'Dunkerque, Batalla de Inglaterra y el Blitz', 'Dunkirk, Battle of Britain and the Blitz', 'Europa occidental', 'Western Europe'),
      L('w02-barbarroja-stalingrado', 'Operación Barbarroja, Leningrado y Stalingrado', 'Operation Barbarossa, Leningrad and Stalingrad', 'Frente oriental', 'Eastern Front'),
      L('w03-holocausto-resistencia', 'El Holocausto y la resistencia europea', 'The Holocaust and European resistance', 'Europa', 'Europe'),
      L('w04-dia-d-berlin', 'El Día D, la liberación y la caída de Berlín', 'D-Day, liberation and the fall of Berlin', 'Europa', 'Europe'),
      find('63-guerra-pacifico'),
      L('w05-pacifico-hiroshima', 'De Midway e Iwo Jima a Hiroshima', 'From Midway and Iwo Jima to Hiroshima', 'Pacífico', 'Pacific'),
    ],
  },
  {
    id: 'g-u4', title: { es: 'Otras guerras del siglo XX', en: 'Other 20th-century wars' }, period: { es: 'desde 1914', en: 'since 1914' },
    lessons: [
      find('59-primera-guerra'),
      find('61-entreguerras'),
      L('g08-corea', 'La guerra de Corea', 'The Korean War', 'Corea', 'Korea'),
      L('g09-vietnam', 'La guerra de Vietnam', 'The Vietnam War', 'Sudeste asiático', 'Southeast Asia'),
      find('64-guerra-fria'),
    ],
  },
];

/** Curso de historia de España: de los íberos a la España actual en profundidad. */
export const SPAIN: Unit[] = [
  {
    id: 'e-u1', title: { es: 'Raíces, Roma y Edad Media', en: 'Roots, Rome and Middle Ages' }, period: { es: 'hasta 1492', en: 'to 1492' },
    lessons: [
      L('e01-tartessos-iberos', 'Íberos, celtas y Tartessos', 'Iberians, Celts and Tartessos', 'Península ibérica', 'Iberian Peninsula'),
      L('e02-hispania-romana', 'Hispania romana', 'Roman Hispania', 'Hispania', 'Hispania'),
      find('23-al-andalus'),
      L('e03-reinos-cristianos', 'Los reinos cristianos y la Reconquista', 'Christian kingdoms and the Reconquista', 'Península ibérica', 'Iberian Peninsula'),
    ],
  },
  {
    id: 'e-u2', title: { es: 'Imperio, Siglo de Oro y siglo XIX', en: 'Empire, Golden Age and 19th century' }, period: { es: '1492–1931', en: '1492–1931' },
    lessons: [
      find('40-imperio-espanol'),
      L('e04-siglo-de-oro', 'El Siglo de Oro español', 'The Spanish Golden Age', 'España', 'Spain'),
      L('e07-borbones-ilustracion', 'Los Borbones y la España ilustrada', 'The Bourbons and Enlightened Spain', 'España', 'Spain'),
      L('e05-constitucion-1812', '1808 y la Pepa: la Constitución de Cádiz', '1808 and the Constitution of Cadiz', 'España', 'Spain'),
      L('e08-siglo-xix-98', 'El convulso siglo XIX y la crisis del 98', 'The turbulent 19th century and 1898', 'España, Cuba y Filipinas', 'Spain, Cuba and Philippines'),
    ],
  },
  {
    id: 'e-u3', title: { es: 'República, Guerra Civil y Lorca', en: 'Republic, Civil War and Lorca' }, period: { es: '1931–1939', en: '1931–1939' },
    lessons: [
      L('e09-segunda-republica', 'La Segunda República española', 'The Second Spanish Republic', 'España', 'Spain'),
      L('e10-guerra-civil-1', 'Guerra Civil I: el golpe, las dos Españas y Madrid', 'Civil War I: the coup, two Spains and Madrid', 'España', 'Spain'),
      L('e11-guerra-civil-2', 'Guerra Civil II: Guernica, el frente norte y Teruel', 'Civil War II: Guernica, the northern front and Teruel', 'España', 'Spain'),
      L('e12-guerra-civil-3', 'Guerra Civil III: el Ebro, el exilio y 1939', 'Civil War III: the Ebro, exile and 1939', 'España y Francia', 'Spain and France'),
      L('e13-lorca-27', 'Federico García Lorca y la Generación del 27', 'Federico García Lorca and the Generation of ’27', 'Granada, Madrid y Nueva York', 'Granada, Madrid and New York'),
    ],
  },
  {
    id: 'e-u4', title: { es: 'Franquismo, Transición y España europea', en: 'Francoism, Transition and European Spain' }, period: { es: 'desde 1939', en: 'since 1939' },
    lessons: [
      L('e14-franquismo', 'Posguerra y dictadura franquista', 'Postwar and Francoist dictatorship', 'España', 'Spain'),
      L('e06-transicion-espana', 'La Transición y la Constitución de 1978', 'The Spanish Transition and 1978 Constitution', 'España', 'Spain'),
      L('e15-espana-europea', 'España en Europa y el siglo XXI', 'Spain in Europe and the 21st century', 'España y Europa', 'Spain and Europe'),
    ],
  },
];

/** Curso de historias regionales del mundo basadas en libros de referencia. */
export const REGIONS: Unit[] = [
  {
    id: 'r-u1', title: { es: 'Historia de América Latina', en: 'History of Latin America' }, period: { es: 'siglos XVI–XXI', en: '16th–21st c.' },
    lessons: [
      L('r01-virreinatos-america', 'Los virreinatos americanos y el mestizaje', 'American viceroyalties and mestizaje', 'América Latina', 'Latin America'),
      find('52-independencias-latam'),
      L('r02-revolucion-mexicana', 'La Revolución mexicana', 'The Mexican Revolution', 'México', 'Mexico'),
      L('r03-latam-siglo-xx', 'América Latina en el siglo XX: revoluciones y democracia', '20th-century Latin America: revolutions and democracy', 'América Latina', 'Latin America'),
    ],
  },
  {
    id: 'r-u2', title: { es: 'Historia de Europa', en: 'History of Europe' }, period: { es: 'siglos XII–XXI', en: '12th–21st c.' },
    lessons: [
      L('r04-europa-medieval-ciudades', 'Catedrales, universidades y ligas comerciales', 'Cathedrals, universities and trade leagues', 'Europa', 'Europe'),
      L('r05-europa-posguerra', 'Postguerra: reconstrucción, Mayo del 68 y la UE', 'Postwar Europe: rebuilding, 1968 and the EU', 'Europa', 'Europe'),
      L('r06-balcanes-europa-este', 'Europa del Este y los Balcanes', 'Eastern Europe and the Balkans', 'Europa del Este', 'Eastern Europe'),
    ],
  },
  {
    id: 'r-u3', title: { es: 'Historia de Asia y Eurasia', en: 'History of Asia and Eurasia' }, period: { es: 'de la Ruta de la Seda a hoy', en: 'Silk Road to today' },
    lessons: [
      L('r07-ruta-seda-eurasia', 'La Ruta de la Seda: puentes de Eurasia', 'The Silk Roads: bridges of Eurasia', 'Eurasia', 'Eurasia'),
      L('r08-china-moderna', 'China moderna: de los Qing al siglo XXI', 'Modern China: from the Qing to the 21st century', 'China', 'China'),
      L('r09-japon-moderno', 'Japón contemporáneo: de 1945 al siglo XXI', 'Modern Japan: from 1945 to the 21st century', 'Japón', 'Japan'),
      L('r10-india-contemporanea', 'India tras Gandhi: partición y democracia', 'India after Gandhi: partition and democracy', 'India', 'India'),
    ],
  },
  {
    id: 'r-u4', title: { es: 'África y Oriente Próximo', en: 'Africa and the Middle East' }, period: { es: 'de los grandes reinos a hoy', en: 'great kingdoms to today' },
    lessons: [
      L('r11-africa-reinos-comercio', 'Grandes reinos de África: Etiopía, Benín y Tombuctú', 'Great kingdoms of Africa: Ethiopia, Benin and Timbuktu', 'África', 'Africa'),
      L('r12-mundo-arabe-clasico', 'El mundo árabe clásico: Damasco, El Cairo y Córdoba', 'The classical Arab world: Damascus, Cairo and Córdoba', 'Mundo árabe', 'Arab world'),
      L('r13-egipto-moderno-nasser', 'Egipto moderno y el despertar árabe', 'Modern Egypt and the Arab awakening', 'Egipto y Oriente Próximo', 'Egypt and Middle East'),
    ],
  },
];

export interface CourseBook { title: string; author: string }
export interface Course { id: string; title: Text; blurb: Text; books?: CourseBook[]; units: Unit[] }

export const COURSES: Course[] = [
  {
    id: 'espana',
    title: { es: 'Historia de España', en: 'History of Spain' },
    blurb: { es: 'De Tartessos e Hispania al Siglo de Oro, República, Guerra Civil, Lorca y la España europea.', en: 'From Tartessos and Hispania to the Golden Age, Republic, Civil War, Lorca and modern Spain.' },
    books: [
      { title: 'La Guerra Civil española', author: 'Antony Beevor' },
      { title: 'La Guerra Civil española', author: 'Hugh Thomas' },
      { title: 'El holocausto español', author: 'Paul Preston' },
      { title: 'Federico García Lorca: una vida', author: 'Ian Gibson' },
      { title: 'España 1808–2008', author: 'Raymond Carr' },
      { title: 'La España imperial / Historia de España', author: 'J. H. Elliott · J. Pérez' },
    ],
    units: SPAIN,
  },
  {
    id: 'guerras',
    title: { es: 'Grandes guerras y II GM', en: 'Great wars & WWII' },
    blurb: { es: 'Bloque a fondo sobre la Segunda Guerra Mundial y campañas decisivas sobre el mapa.', en: 'In-depth World War II series plus decisive campaigns across the map.' },
    books: [
      { title: 'La Segunda Guerra Mundial · Stalingrado · El Día D', author: 'Antony Beevor' },
      { title: 'Tierras de sangre', author: 'Timothy Snyder' },
      { title: 'Auge y caída del Tercer Reich', author: 'William L. Shirer' },
      { title: 'Descenso a los infiernos', author: 'Ian Kershaw' },
    ],
    units: WARS,
  },
  {
    id: 'regiones',
    title: { es: 'Historias por regiones', en: 'Regional histories' },
    blurb: { es: 'América Latina, Europa, Asia, África y Oriente Próximo basados en grandes libros de historia.', en: 'Latin America, Europe, Asia, Africa and the Middle East grounded in acclaimed history books.' },
    books: [
      { title: 'Born in Blood and Fire', author: 'John Charles Chasteen' },
      { title: 'Historia contemporánea de América Latina', author: 'Tulio Halperin Donghi' },
      { title: 'Postguerra · Europa: una historia', author: 'Tony Judt · Norman Davies' },
      { title: 'El corazón del mundo · En busca de la China moderna', author: 'P. Frankopan · J. Spence' },
      { title: 'A Modern History of Japan · India After Gandhi', author: 'A. Gordon · R. Guha' },
      { title: 'África · La historia de los árabes', author: 'John Iliffe · Albert Hourani' },
    ],
    units: REGIONS,
  },
  {
    id: 'mundo',
    title: { es: 'Historia del mundo', en: 'World history' },
    blurb: { es: 'De los primeros humanos a hoy, por todo el planeta.', en: 'From the first humans to today, all around the planet.' },
    units: CURRICULUM,
  },
  {
    id: 'ciencia',
    title: { es: 'Historia de la ciencia', en: 'History of science' },
    blurb: { es: 'Las ideas que cambiaron cómo entendemos el mundo.', en: 'The ideas that changed how we understand the world.' },
    units: SCIENCE,
  },
  {
    id: 'atlas',
    title: { es: 'Enciclopedia de la historia', en: 'Encyclopedia of history' },
    blurb: {
      es: 'Cientos de clases sobre los temas esenciales de la historia, contadas con frases de Wikipedia, fotos y vídeos libres.',
      en: 'Hundreds of lessons on the essential topics of history, told with Wikipedia sentences and free photos and videos.',
    },
    units: atlas as Unit[],
  },
  // Un curso sin clases todavía no se enseña.
].filter((c) => c.units.length);

/** Curso y número de una clase (para el rótulo «Ciencia · clase 3»). */
export function lessonPlace(id: string) {
  for (const c of COURSES) {
    const all = c.units.flatMap((u) => u.lessons);
    const i = all.findIndex((l) => l.id === id);
    if (i >= 0) return { course: c, number: i + 1, next: all[i + 1] };
  }
  return null;
}
