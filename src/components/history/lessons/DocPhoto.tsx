import React, { useState } from 'react';

/**
 * Mapas, planos y esquemas, que recortados no se entienden. En Commons casi siempre son SVG o GIF, y también
 * tres de cada cuatro PNG; de los PNG se apartan los que por el nombre son retratos, fotos o cuadros.
 */
const ART = /portrait|retrato|statue|painting|museum|library|photo|cropped|view|scene|monument|temple|coin/i;
const isSheet = (url: string) => {
  const file = decodeURIComponent(url).replace(/\/\d+px-[^/]*$/, '');
  return /\.(svg|gif)$/i.test(file) || (/\.png$/i.test(file) && !ART.test(file));
};

interface Props {
  url: string;
  on: boolean;
  ready: boolean;
  /** Movimiento de cámara para las fotos que llenan la pantalla (vacío si se pide menos movimiento). */
  motion: string;
  /** Alterna el sentido del recorrido. */
  back: boolean;
  ms: number;
  onLoad: () => void;
  onError: () => void;
}

/**
 * Foto a pantalla completa. En un móvil vertical un cuadro apaisado pierde dos tercios al recortarse:
 * la cámara lo recorre de lado a lado. Los planos y mapas salen enteros sobre su propio fondo desenfocado.
 */
export const DocPhoto: React.FC<Props> = ({ url, on, ready, motion, back, ms, onLoad, onError }) => {
  const [pan, setPan] = useState(0);
  const fade = `transition-opacity duration-1000 ${on && ready ? 'opacity-100' : 'opacity-0'}`;
  const measure = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    // Lo que sobra a cada lado, en anchos de pantalla. Como mucho se recorre 0,35 a cada lado para que no maree.
    const spare = ((w / h) * window.innerHeight) / window.innerWidth - 1;
    setPan(spare > 0.35 ? Math.min(0.35, spare / 2) : 0);
    onLoad();
  };

  if (isSheet(url))
    return (
      <div className={`doc-layer absolute inset-0 overflow-hidden ${fade}`}>
        <img src={url} alt="" className="doc-sheet-back absolute inset-0 h-full w-full object-cover" />
        {/* Por debajo del título y del pie. */}
        <div className="absolute inset-x-3 bottom-[20%] top-[42%] flex items-center justify-center">
          <img
            src={url}
            alt=""
            className={`max-h-full max-w-full rounded-lg bg-slate-100 shadow-2xl ${on && motion ? 'doc-sheet' : ''}`}
            onLoad={onLoad}
            onError={onError}
          />
        </div>
      </div>
    );
  return (
    <img
      src={url}
      alt=""
      className={`doc-layer absolute inset-0 h-full w-full object-cover ${fade} ${on && motion ? (pan ? 'doc-pan' : motion) : ''}`}
      style={
        pan
          ? // La imagen se ensancha lo justo para el recorrido; así basta con moverla, sin volver a pintarla.
            { left: `${-pan * 100}%`, width: `${(1 + 2 * pan) * 100}%`, maxWidth: 'none', animationDuration: `${ms}ms`, animationDirection: back ? 'reverse' : undefined, ['--pan' as string]: `${pan * 100}vw` }
          : { animationDuration: `${ms}ms` }
      }
      onLoad={measure}
      onError={onError}
    />
  );
};
