# Geografía e Historia — Globo 3D, Quizzes y Academia de Historia

Aplicación web progresiva (PWA) interactiva que combina un **globo terráqueo 3D vectorial**, **quizzes geográficos por continentes, subregiones y modos de juego** y una **Academia de Historia narrada e interactiva** con más de 120 clases ilustradas sobre el mapa, 5.000 lugares históricos y viaje en el tiempo.

## Características principales

- **Academia de Historia (5 cursos interactivos):**
  - **Historia de España** (de Tartessos e Hispania al Siglo de Oro, Segunda República, Guerra Civil española en 3 partes, Federico García Lorca y la Generación del 27, Franquismo, Transición y España europea).
  - **Historia del mundo** (de la salida de África al siglo XXI).
  - **Grandes guerras y Segunda Guerra Mundial a fondo** (de Maratón y Aníbal a un bloque monográfico completo sobre la Segunda Guerra Mundial: Batalla de Inglaterra, Barbarroja y Stalingrado, Holocausto y resistencia, Día D y Berlín, Pacífico e Hiroshima).
  - **Historias regionales del mundo** (América Latina, Europa, Asia, África y Oriente Próximo).
  - **Historia de la ciencia** (de Eratóstenes a internet).
  - Clases narradas con cámara cinematográfica sobre el globo 3D, flechas de campaña animadas, zonas coloreadas, cifras clave, preguntas interactivas con racha, estrellas, XP y compañero animado.
- **Globo 3D interactivo (MapLibre GL JS v5):** rotación fluida, zoom vectorial nítido hasta microestados y alternancia entre **Globo 3D** y **Mapa 2D**.
- **Atlas 3D (sección propia):** al tocar un país se abre su ficha con idiomas, situación actual, breve historia y un hito histórico, en español e inglés. Hay un archivo por país en `public/atlas/<ISO2>.json`, con el mes en que se escribió (`updated`). Para ponerlas al día, el paso `atlas-fetch` de la Action descarga las fuentes a `data/atlas/sources/` (no se guardan en main) y después se redactan de nuevo.
- **Catálogo de Geografía por continentes y subregiones:** Países, Capitales, Ciudades (+175) y un modo de repaso sin preguntas, más creador de quizzes personalizados.
- **Guardado local + sincronización opcional en la nube.**

---

## Bibliografía histórica de referencia (libros base por región y bloque)

Las clases de la Academia de Historia siguen la estructura narrativa, cronológica e historiográfica de obras de referencia reconocidas internacionalmente para cada región y época. Cada cifra, fecha, coordenada y fotografía visible en las clases se verifica además contra fuentes abiertas (Wikipedia y Wikimedia Commons) mediante `scripts/history/lessons.mjs validate`.

### Historia de España
| Obra de referencia | Autor/a | Enfoque y clases inspiradas |
| --- | --- | --- |
| *Historia de España* | Joseph Pérez | Visión panorámica desde la Hispania antigua hasta la España contemporánea (`e01`–`e04`, `e07`, `e15`). |
| *La España imperial, 1469–1716* (*Imperial Spain*) | John H. Elliott | Reyes Católicos, monarquía hispánica, Siglo de Oro y cambio dinástico (`e03`, `40-imperio-espanol`, `e04`, `e07`). |
| *España 1808–2008* (*Spain 1808–1975*) | Raymond Carr | Guerra de la Independencia, Constitución de Cádiz, siglo XIX, crisis del 98, franquismo y Transición (`e05`, `e08`, `e14`, `e06`, `e15`). |
| *La Guerra Civil española* (*The Battle for Spain*) | Antony Beevor | Análisis militar, político e internacional del conflicto en tres entregas (`e10-guerra-civil-1`, `e11-guerra-civil-2`, `e12-guerra-civil-3`). |
| *La Guerra Civil española* (*The Spanish Civil War*) | Hugh Thomas | Síntesis clásica de la Segunda República, los frentes, la retaguardia y el exilio (`e09-segunda-republica`, `e10`, `e12`). |
| *El holocausto español* (*The Spanish Holocaust*) | Paul Preston | Represión, retaguardia, violencia política y memoria de la República, la guerra y la posguerra (`e09`, `e11`, `e12`, `e14`). |
| *Federico García Lorca: una vida* | Ian Gibson | Biografía de referencia sobre Granada, la Residencia de Estudiantes, Nueva York, *La Barraca*, su obra teatral y poética y su asesinato en 1936 (`e13-lorca-27`). |

### Segunda Guerra Mundial y Grandes Conflictos
| Obra de referencia | Autor/a | Enfoque y clases inspiradas |
| --- | --- | --- |
| *La Segunda Guerra Mundial* (*The Second World War*) | Antony Beevor | Panorama global de los frentes europeo, norteafricano y del Pacífico (`62-segunda-guerra-europa`, `63-guerra-pacifico`, `w01`, `w05`). |
| *Stalingrado* y *El Día D* (*Stalingrad* / *D-Day*) | Antony Beevor | Campañas decisivas del frente oriental y el desembarco de Normandía (`w02-barbarroja-stalingrado`, `w04-dia-d-berlin`). |
| *Tierras de sangre* (*Bloodlands*) | Timothy Snyder | Europa oriental entre 1933 y 1945, el Holocausto y la ocupación (`w02`, `w03-holocausto-resistencia`). |
| *Auge y caída del Tercer Reich* (*The Rise and Fall of the Third Reich*) | William L. Shirer | Ascenso nazi, maquinaria de guerra, resistencia y juicio de Núremberg (`61-entreguerras`, `w01`, `w03`). |
| *Descenso a los infiernos* (*To Hell and Back*) | Ian Kershaw | Crisis europea de entreguerras, Segunda Guerra Mundial y posguerra (`59-primera-guerra`, `w01`, `w04`). |

### América Latina
| Obra de referencia | Autor/a | Enfoque y clases inspiradas |
| --- | --- | --- |
| *Born in Blood and Fire: A Concise History of Latin America* | John Charles Chasteen | Conquista, virreinatos, mestizaje, independencias y siglo XX (`34-aztecas-incas`, `38-conquista-america`, `r01-virreinatos-america`, `52-independencias-latam`). |
| *Historia contemporánea de América Latina* | Tulio Halperin Donghi | Formación de los Estados nacionales, Revolución mexicana y política contemporánea (`r02-revolucion-mexicana`, `r03-latam-siglo-xx`). |

### Europa
| Obra de referencia | Autor/a | Enfoque y clases inspiradas |
| --- | --- | --- |
| *Europa: una historia* (*Europe: A History*) | Norman Davies | Historia integral de Europa occidental, central y oriental desde la Edad Media (`24-carlomagno`, `r04-europa-medieval-ciudades`, `r06-balcanes-europa-este`). |
| *Postguerra: una historia de Europa desde 1945* (*Postwar*) | Tony Judt | Reconstrucción tras 1945, Estado del bienestar, integración europea, bloque del Este y Balcanes (`r05-europa-posguerra`, `r06-balcanes-europa-este`, `70-fin-urss`). |

### Asia y Eurasia
| Obra de referencia | Autor/a | Enfoque y clases inspiradas |
| --- | --- | --- |
| *El corazón del mundo* (*The Silk Roads*) | Peter Frankopan | Rutas comerciales, culturales y geopolíticas que conectaron Asia, Oriente Próximo y Europa (`15-qin-han`, `r07-ruta-seda-eurasia`). |
| *En busca de la China moderna* (*The Search for Modern China*) | Jonathan Spence | De la dinastía Qing y las guerras del opio a la revolución y la China contemporánea (`42-ming-qing`, `55-opio`, `65-revolucion-china`, `r08-china-moderna`). |
| *A Modern History of Japan* | Andrew Gordon | Japón Tokugawa, Restauración Meiji y transformación contemporánea desde 1945 (`43-tokugawa`, `56-meiji`, `r09-japon-moderno`). |
| *India After Gandhi* | Ramachandra Guha | Independencia, partición, consolidación democrática y desarrollo de la India contemporánea (`66-descolonizacion-asia`, `r10-india-contemporanea`). |

### África y Oriente Próximo
| Obra de referencia | Autor/a | Enfoque y clases inspiradas |
| --- | --- | --- |
| *África: historia de un continente* (*Africans: The History of a Continent*) | John Iliffe | Grandes reinos africanos, comercio transahariano e índico, colonización y descolonización (`18-kush-aksum`, `28-mali`, `32-zimbabue-swahili`, `r11-africa-reinos-comercio`, `67-descolonizacion-africa`). |
| *La historia de los árabes* (*A History of the Arab Peoples*) | Albert Hourani | Civilización islámica clásica, centros del saber, Egipto moderno y Oriente Próximo contemporáneo (`22-islam`, `c05-casa-sabiduria`, `r12-mundo-arabe-clasico`, `r13-egipto-moderno-nasser`, `69-oriente-proximo`). |

---

## Ejecutar en local

```bash
npm install
npm run dev
```

Abre `http://localhost:5173` en tu navegador.

## Conectar con Supabase (opcional)

1. Crea un proyecto gratuito en [Supabase](https://supabase.com).
2. Abre el **SQL Editor** en Supabase y ejecuta el contenido de `supabase/schema.sql`.
3. Copia `.env.example` a `.env.local` y rellena `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

## Pipeline de datos históricos

Los datos del mapa y las clases narradas se gestionan desde `scripts/history/` (ver `data/history/README.md`):

```bash
node scripts/history/lessons.mjs validate
node scripts/history/lessons.mjs build
npm run history:test
npm run build
```

Para el satélite al máximo zoom hace falta `VITE_ESRI_API_KEY` (ver `.env.example`).

## Despliegue

Solo se despliega `main`. `vercel.json` desactiva los despliegues de las ramas `claude/**` y `agy/**`, porque el plan gratuito admite 100 al día entre todas las apps ([límites](https://vercel.com/docs/limits)). Antes de fusionar hay que comprobar en local: `npx tsc -b --noEmit`, `npm run build` y `npm run history:test`.

## Películas: clases en formato documental

Una película es una clase narrada en inglés donde la imagen sigue a la voz, con subtítulos en inglés o en español. Las clases que aún no tienen película usan el reproductor normal.

- **Guion:** `data/history/films/<id>.json`. Cada plano tiene lo que se dice (`say`, frase a frase), lo que se ve (un cuadro con encuadre inicial y final, un vídeo de Wikimedia Commons o el mapa con su ruta) y la pausa final (`after`). Todo texto visible va como `{"en", "es"}`. Cada dato sale de los artículos de la clase. El formato completo está en `src/components/history/lessons/film.ts`.
- **Montaje:** `python scripts/history/film.py <id> <carpeta de la voz> <carpeta del reconocedor>` graba la voz, pone la música, mide los tiempos, reduce las imágenes a `public/history/films/` y pone la película al día en `index.json`, la lista que lee la app. Se ejecuta en el ordenador, gratis; la cabecera del script dice qué hay que bajar.
- **Reproductor:** `src/components/history/lessons/FilmPlayer.tsx`. Todo se calcula con el reloj del audio.
- **Voz:** sintética, [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) con el narrador británico `bm_george` (licencia Apache 2.0).
- **Música:** grabaciones de orquesta en dominio público o CC0 (Musopen, en Wikimedia Commons), guardadas con sus créditos en `data/history/music/`. Un plano con `"music": "<archivo>"` cambia de pieza; si ningún plano la pide, el script sintetiza un fondo.

Las fichas de lugares en inglés citan la Wikipedia inglesa (CC BY-SA 4.0) y se descargan con el paso `details-en` de la Action.

## Mapa de las clases: relieve, agua y fronteras

- **Relieve:** [Terrain Tiles](https://registry.opendata.aws/terrain-tiles) (datos abiertos en AWS, sin clave ni coste). Si no cargan, el mapa se ve plano y la clase sigue igual. Atribución que piden sus proveedores ([texto original](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)): ArcticDEM (DigitalGlobe, Inc., NSF awards 1043681, 1559691 y 1542736); Australia © Commonwealth of Australia (Geoscience Australia) 2017; Austria © offene Daten Österreichs – DGM Österreich; Canadá: Open Government Licence – Canada; Europa: Copernicus, financiado por la Unión Europea – EU-DEM; ETOPO1: U.S. National Oceanic and Atmospheric Administration; México: INEGI, Continental relief, 2016; Nueva Zelanda © 2011 Land Information New Zealand; Noruega © Kartverket; Reino Unido © Environment Agency 2015; 3DEP, GMTED2010 y SRTM: U.S. Geological Survey.
- **Ríos y lagos:** [Natural Earth](https://www.naturalearthdata.com/) 1:50m, dominio público. Se regeneran con `node scripts/history/water.mjs` en `public/history/water.json`.
- **Fronteras de cada época:** [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria), de Seshat Global History Databank ([artículo](https://doi.org/10.1038/s41597-025-04516-9)), licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modificado: solo estados, contornos simplificados y repartidos en archivos por épocas (`public/history/borders/`), y corregida una errata (el imperio de Alejandro figuraba como reino ptolemaico entre 331 y 324 a. C.). Se regeneran con `node scripts/history/borders.mjs <cliopatria.geojson>`; los nombres en español que falten, con el paso `polity-names` de la Action. Son una reconstrucción aproximada. El reproductor colorea solo los estados que son tema de la clase o que la escena nombra, así que las clases nuevas las reciben sin tocar sus datos.
