import React, { useEffect, useMemo, useState } from 'react';
import { Check, Search, SlidersHorizontal, X } from 'lucide-react';
import { COUNTRIES } from '../data/countries';
import { getContinentLabel } from '../lib/geoUtils';
import { L, countryName } from '../lib/i18n';
import { ContinentId, CustomQuiz, PlayableQuizMode } from '../types/geo';
import { FlagIcon } from './FlagIcon';

interface CustomQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveAndPlay: (quiz: Omit<CustomQuiz, 'id' | 'createdAt'>) => void;
}

const CONTINENTS: { id: 'all' | ContinentId; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'europa', label: 'Europa' },
  { id: 'asia', label: 'Asia' },
  { id: 'africa', label: 'África' },
  { id: 'america', label: 'América' },
  { id: 'oceania', label: 'Oceanía' },
];

export const CustomQuizModal: React.FC<CustomQuizModalProps> = ({
  isOpen,
  onClose,
  onSaveAndPlay,
}) => {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<PlayableQuizMode>('countries');
  const [continentFilter, setContinentFilter] = useState<'all' | ContinentId>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COUNTRIES.filter((c) => {
      if (continentFilter !== 'all' && c.continent !== continentFilter) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          countryName(c.name, c.iso2).toLowerCase().includes(q) ||
          c.capital.toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [continentFilter, search]);

  if (!isOpen) return null;

  const selectedSet = new Set(selectedIds);

  const toggleCountry = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredCountries.forEach((c) => next.add(c.id));
      return Array.from(next);
    });
  };

  const clearSelection = () => setSelectedIds([]);

  const handleSubmit = () => {
    if (selectedIds.length < 2) return;
    const cleanTitle =
      title.trim() ||
      L(`Mi reto (${selectedIds.length} países)`, `My quiz (${selectedIds.length} countries)`);
    onSaveAndPlay({
      title: cleanTitle,
      mode,
      countryIds: selectedIds,
    });
    setTitle('');
    setSelectedIds([]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-quiz-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-white/15 bg-surface-raised shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/15 text-emerald-300">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="custom-quiz-title" className="font-serif text-lg font-bold text-white">
                {L('Crear reto personalizado', 'Create a custom quiz')}
              </h2>
              <p className="text-xs text-slate-400">
                {L('Elige exactamente los países que quieres practicar', 'Pick the exact countries you want to practise')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={L('Cerrar creador de reto', 'Close quiz builder')}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-white/10 px-5 py-3.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="custom-quiz-name" className="sr-only">
                {L('Nombre del reto', 'Quiz name')}
              </label>
              <input
                id="custom-quiz-name"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={L('Nombre del reto (ej. Examen de Asia)', 'Quiz name (e.g. Asia exam)')}
                className="w-full rounded-lg border border-white/15 bg-surface-base px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-sky-400"
              />
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-surface-base p-1">
              {(['countries', 'capitals', 'cities'] as PlayableQuizMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={`rounded-md py-1.5 text-xs font-semibold transition ${
                    mode === m
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m === 'countries'
                    ? L('Países', 'Countries')
                    : m === 'capitals'
                    ? L('Capitales', 'Capitals')
                    : L('Ciudades', 'Cities')}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 overflow-x-auto">
              {CONTINENTS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setContinentFilter(c.id)}
                  aria-pressed={continentFilter === c.id}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    continentFilter === c.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {c.id === 'all' ? L('Todos', 'All') : getContinentLabel(c.id)}
                </button>
              ))}
            </div>

            <div className="relative min-w-[160px] flex-1">
              <label htmlFor="custom-quiz-filter" className="sr-only">
                {L('Filtrar país', 'Filter country')}
              </label>
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="custom-quiz-filter"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={L('Filtrar país...', 'Filter countries...')}
                className="w-full rounded-lg border border-white/15 bg-surface-base py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-slate-400 focus:border-sky-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-300 tabular-nums">
              {L(
                `${selectedIds.length} seleccionados (mín. 2)`,
                `${selectedIds.length} selected (min. 2)`
              )}
            </span>
            <div className="flex gap-3">
              <button
                onClick={selectAllVisible}
                className="font-medium text-sky-300 hover:underline"
              >
                {L('Seleccionar visibles', 'Select visible')}
              </button>
              {selectedIds.length > 0 && (
                <button onClick={clearSelection} className="text-slate-300 hover:text-white">
                  {L('Limpiar', 'Clear')}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {filteredCountries.map((country) => {
              const checked = selectedSet.has(country.id);
              return (
                <button
                  key={country.id}
                  onClick={() => toggleCountry(country.id)}
                  aria-pressed={checked}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                    checked
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-white'
                      : 'border-white/10 bg-surface-base/55 text-slate-200 hover:bg-surface-subtle/70'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FlagIcon iso2={country.iso2} size="sm" />
                    <span className="truncate font-medium">
                      {countryName(country.name, country.iso2)}
                    </span>
                  </span>
                  {checked && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/10 px-5 py-3.5">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            {L('Cancelar', 'Cancel')}
          </button>
          <button
            disabled={selectedIds.length < 2}
            onClick={handleSubmit}
            className="rounded-lg bg-sky-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-40"
          >
            {L('Guardar y empezar', 'Save and start')} ({selectedIds.length})
          </button>
        </div>
      </div>
    </div>
  );
};
