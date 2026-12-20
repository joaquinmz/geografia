// Temario del curso de historia del mundo: de los primeros humanos a hoy, todas las regiones.
// Una clase está disponible cuando existe public/history/lessons/<id>.json (lo genera history:lessons).
import type { Text } from '../../../lib/i18n';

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
      L('30-mongoles', 'El Imperio mongol', 'The Mongol Empire', 'Eurasia', 'Eurasia'),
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
      L('45-revolucion-cientifica', 'La revolución científica', 'The Scientific Revolution', 'Europa', 'Europe'),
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
