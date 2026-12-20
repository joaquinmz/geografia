# Geografía — Globo 3D y Quizzes de Países, Capitales y Ciudades

Aplicación web interactiva que combina el **globo terráqueo 3D vectorial** (al estilo **StudyGe**) con los **quizzes por continentes, subregiones y modos de juego** (al estilo **Seterra**).

## Características principales

- **Globo 3D interactivo (MapLibre GL JS v5)**: rotación fluida, zoom vectorial nítido hasta islas y microestados, y botón para alternar entre **Globo 3D** y **Mapa 2D**.
- **Catálogo predefinido por continentes y subregiones**:
  - Todo el Mundo
  - Asia (Toda Asia, **Asia del Este**, Sudeste Asiático, Asia del Sur, Asia Central, Medio Oriente)
  - Europa (Toda Europa, Europa Occidental, Europa del Sur, Europa del Norte, Europa Oriental)
  - África (Toda África, Norte de África, África Occidental, África Oriental, África Central, África del Sur)
  - América (Toda América, América del Norte, Centroamérica y Caribe, América del Sur)
  - Oceanía
- **4 modos de juego**:
  - **Países**: toca el país en el globo (con pines clicables para microestados).
  - **Capitales**: ubica cada capital en su país o marcador.
  - **Ciudades**: más de 175 grandes ciudades del mundo con pines interactivos.
  - **Atlas 3D (Explorar)**: toca cualquier país para ver bandera, capital, población y superficie.
- **Sistema Seterra de intentos**: acierto a la 1ª (verde), 2ª (amarillo), 3ª (naranja), revelación automática con pulso rojo tras 3 fallos, aviso *"Eso es [X]"* al fallar y botón de **Repasar fallos**.
- **Creador de quizzes personalizados**: elige exactamente qué países practicar.
- **Guardado local + listo para Supabase, GitHub y Vercel**.

## Ejecutar en local

```bash
npm install
npm run dev
```

Abre `http://localhost:5173` en tu navegador.

## Conectar con Supabase (cuando quieras activar la nube)

1. Crea un proyecto gratuito en [Supabase](https://supabase.com).
2. Abre el **SQL Editor** en Supabase y ejecuta el contenido de `supabase/schema.sql`.
3. Copia `.env.example` a `.env.local` y rellena `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

## Subir a GitHub y desplegar en Vercel

```bash
git init
git add .
git commit -m "Versión inicial de Geografía"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/geografia.git
git push -u origin main
```

Luego importa el repositorio en [Vercel](https://vercel.com), añade (opcionalmente) `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en *Environment Variables* y haz clic en **Deploy**.

## Sección Historia

Mapa histórico con puntos por categoría, fichas y satélite al máximo zoom. Los datos se generan con los scripts de `scripts/history` (ver `data/history/README.md`).
Para el satélite hace falta `VITE_ESRI_API_KEY` (clave de ArcGIS restringida por dominio, ver `.env.example`).
