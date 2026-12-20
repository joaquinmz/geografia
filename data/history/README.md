# Datos de la sección Historia

Todo lo que se ve en el mapa sale de aquí. **Nada se inventa**: coordenadas, fechas y nombres vienen de Wikidata;
la foto, de Wikimedia Commons (solo licencias CC0, dominio público, CC BY y CC BY-SA); el texto base, de Wikipedia.
La IA solo redacta la ficha con palabras propias y esa redacción se valida contra las fuentes.

## Carpetas

| Carpeta | Qué hay | Quién la escribe |
|---|---|---|
| `names/<cat>.json` | Nombres escritos a mano de sitios que queremos sí o sí | a mano |
| `candidates/<cat>.json` | Resultado de las consultas SPARQL, ordenado por nº de idiomas de Wikipedia | `history:candidates` |
| `resolved/<cat>.json` | Posibles QID de cada nombre de `names/` | `history:resolve` |
| `seeds/<cat>.json` | **Lista final**: `{ "qid", "rank" (1-4), "type" (icono), "sea"?, "noPhoto"? }` | a mano, tras revisar |
| `raw/<QID>.json` | Datos descargados con fecha de consulta (auditables) | `history:fetch` |
| `texts/<QID>.json` | `{ "summary_es", "name_es"?, "further"? }` redactado y revisado | IA + revisión |

`rank` decide desde qué zoom aparece el punto: 1 desde el globo entero, 2 desde z3, 3 desde z5, 4 desde z7.
`further` (libro o documental) solo se admite si tiene artículo en Wikipedia cuya introducción mencione al autor y la palabra de `match` (el tema del punto);
`history:fetch -- --further` lo verifica y marca `verified`.

## Flujo para ampliar

1. Añadir nombres a `names/` o consultas a `scripts/history/queries/`.
2. `history:candidates` / `history:resolve` y elegir QID → `seeds/`.
3. `history:fetch` descarga los datos.
4. Redactar `texts/<QID>.json` (60-90 palabras, solo con lo que dicen las fuentes).
5. `history:fetch -- --further` si hay lectura sugerida.
6. `history:validate` (falla con coordenadas dudosas, fechas incoherentes, duplicados, licencias o cifras sin fuente).
7. `history:build` genera `public/history/index.json` y `public/history/details/<cat>.json`.

## Comandos

```
npm run history:test        # pruebas de los scripts (sin red)
npm run history:candidates  # [categoría]  necesita red
npm run history:resolve     # [categoría]  necesita red
npm run history:fetch       # [--cat X] [--refresh] | --further   necesita red
npm run history:validate
npm run history:build
```

Los comandos con red están pensados para ejecutarse en GitHub (Actions → «Datos de Historia»), o en local.
En una rama `claude/**`, cambiar `data/history/request.json` lanza el paso indicado y guarda el resultado en la rama.

## Qué comprueba el validador

- Coordenadas en rango, distintas de (0,0) y en tierra o a menos de 30 km de la costa (los puntos navales llevan `"sea": true`).
  No comprueba que el punto caiga dentro del país exacto de Wikidata.
- Fecha de inicio ≤ fin, sin fechas futuras; las guerras exigen fecha.
- Sin QID duplicados ni dos puntos de la misma categoría a menos de 200 m con nombre parecido.
- Nombre, artículo de Wikipedia y fecha de consulta presentes.
- Foto con licencia permitida.
- Texto de 20-120 palabras (más corto si la fuente es breve); **toda cifra o año** del texto debe estar en las fuentes (error); los nombres propios que no estén, se avisan para revisión.

Esto atrapa años y nombres inventados, no un error sutil de interpretación: por eso cada ficha se lee además a mano.

## Mapa masivo (`bulk/`)

Además de los ~285 lugares curados (texto redactado y comprobado), el mapa incluye unos 5000 lugares de
todos los países sacados de Wikidata por tipo (batallas, yacimientos, castillos, templos, museos, puentes…,
ver `scripts/history/bulk/classes.mjs`) y todo el Patrimonio de la Humanidad. Su ficha muestra **el inicio
del artículo de Wikipedia en español citado tal cual** (CC BY-SA 4.0), sin texto de IA.

1. `bulk-candidates` (Action): consulta Wikidata → `bulk/candidates.json`.
2. `npm run history:bulk -- select` (sin red): reparte por país (máx. 60 por país y 18 por categoría) → `bulk/selection.json`.
3. `bulk-thin` (Action): segunda consulta, con umbral bajo, para los países con menos de 8 lugares; luego repetir el paso 2.
4. `bulk-fetch` (Action): datos, textos y fotos por lotes → `bulk/raw.json` (se corta sola a la hora y guarda; relanzar para seguir).
5. `npm run history:build`: descarta los que no tienen artículo en español o tienen fechas incoherentes.

## Clases de historia

Curso de historia del mundo (temario en `src/components/history/lessons/curriculum.ts`).
Cada clase se hace así:

1. `lessons/sources/<id>.json`: artículos de Wikipedia (es y en) que sirven de fuente.
2. Paso `lessons-fetch` de la Action (en `request.json`): descarga el artículo completo, su foto principal,
   sus coordenadas y la licencia de cada foto en `lessons/raw/<id>.json`.
3. `lessons/<id>.json`: escenas (cámara, fecha, texto es/en, países resaltados, flechas, lugares, foto).
   Los lugares solo usan coordenadas de Wikipedia (`place`); las flechas son rutas aproximadas.
4. `npm run history:lessons -- validate`: cada cifra y cada nombre de los textos (es y en) debe salir en las
   fuentes; `aliases` traduce nombres (Hawái → Hawaii) y la forma de la fuente también se comprueba.
5. `npm run history:lessons -- build` → `public/history/lessons/` (solo las clases sin problemas).
