import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Compass,
  Flag,
  Globe2,
  Landmark,
  ListChecks,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { CONTINENT_TABS, REGION_PRESETS, regionDesc, regionName, tabLabel } from '../data/regions';
import { L } from '../lib/i18n';
import {
  formatDuration,
  getCitiesForRegion,
  getCountriesForRegion,
  getSpainSubdivisionsForRegion,
} from '../lib/geoUtils';
import { getBestScore } from '../lib/storage';
import { CustomQuiz, PlayableQuizMode, QuizMode, QuizScoreRecord, RegionPreset } from '../types/geo';

interface QuizCatalogProps {
  isOpen: boolean;
  onClose: () => void;
  selectedMode: QuizMode;
  onModeChange: (mode: QuizMode) => void;
  activeRegionId: string;
  scores: QuizScoreRecord[];
  customQuizzes: CustomQuiz[];
  onStartRegion: (region: RegionPreset, mode: QuizMode) => void;
  onStartCustomQuiz: (quiz: CustomQuiz) => void;
  onDeleteCustomQuiz: (id: string) => void;
  onOpenCustomBuilder: () => void;
}

const MODE_OPTIONS: {
  id: QuizMode;
  label: string;
  labelEn: string;
  desc: string;
  descEn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'countries', label: 'Territorios', labelEn: 'Territories', desc: 'Países, CC. AA. o provincias', descEn: 'Countries, regions or provinces', icon: Flag },
  { id: 'capitals', label: 'Capitales', labelEn: 'Capitals', desc: 'Ubica cada capital', descEn: 'Place every capital', icon: Landmark },
  { id: 'cities', label: 'Ciudades', labelEn: 'Cities', desc: 'Grandes ciudades y pines', descEn: 'Major cities and pins', icon: Building2 },
  { id: 'explore', label: 'Repasar', labelEn: 'Review', desc: 'Mira el mapa sin preguntas', descEn: 'Look at the map, no questions', icon: Compass },
];

export const QuizCatalog: React.FC<QuizCatalogProps> = ({
  isOpen,
  onClose,
  selectedMode,
  onModeChange,
  activeRegionId,
  scores,
  customQuizzes,
  onStartRegion,
  onStartCustomQuiz,
  onDeleteCustomQuiz,
  onOpenCustomBuilder,
}) => {
  const [activeTab, setActiveTab] = useState<(typeof CONTINENT_TABS)[number]['id']>('todos');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredPresets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return REGION_PRESETS.filter((preset) => {
      if (activeTab !== 'todos' && preset.group !== activeTab) return false;
      if (q) {
        return (
          preset.name.toLowerCase().includes(q) ||
          regionName(preset).toLowerCase().includes(q) ||
          preset.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTab, search]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/80 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-catalog-title"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-white/15 bg-surface-raised shadow-2xl sm:rounded-2xl"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15 text-sky-300">
              <Globe2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="quiz-catalog-title" className="font-serif text-lg font-bold tracking-tight text-white">
                {L('Catálogo de geografía', 'Geography catalogue')}
              </h2>
              <p className="text-xs text-slate-400">
                {L('Elige un modo y una región del globo para empezar', 'Choose a mode and a region on the globe to begin')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={L('Cerrar catálogo', 'Close catalogue')}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selector de Modo */}
        <div className="border-b border-white/10 bg-surface-base/50 px-5 py-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MODE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = selectedMode === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onModeChange(opt.id)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                    isSelected
                      ? 'border-sky-400/60 bg-sky-500/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? 'text-sky-300' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{L(opt.label, opt.labelEn)}</div>
                    <div className="truncate text-xs text-slate-400">{L(opt.desc, opt.descEn)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filtros de continente + buscador */}
        <div className="flex flex-col gap-2.5 border-b border-white/10 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {CONTINENT_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-sky-600 text-white'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {tabLabel(tab)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <label htmlFor="catalog-search-input" className="sr-only">
                {L('Buscar región', 'Search region')}
              </label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="catalog-search-input"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={L('Buscar región (ej. Asia del Este)', 'Search region (e.g. East Asia)')}
                className="w-full rounded-lg border border-white/15 bg-surface-base py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-sky-400"
              />
            </div>
            <button
              onClick={onOpenCustomBuilder}
              className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{L('Crear', 'Create')}</span>
            </button>
          </div>
        </div>

        {/* Lista de retos */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* Retos personalizados del usuario */}
          {customQuizzes.length > 0 && activeTab === 'todos' && !search.trim() && (
            <div className="mb-5">
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                {L('Tus retos personalizados', 'Your custom quizzes')}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {customQuizzes.map((cq) => {
                  const best = getBestScore(scores, cq.id, cq.mode);
                  const confirming = confirmDeleteId === cq.id;
                  return (
                    <div
                      key={cq.id}
                      className="group flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3.5 transition hover:border-emerald-400/45 hover:bg-emerald-950/35"
                    >
                      <button
                        onClick={() => onStartCustomQuiz(cq)}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">{cq.title}</span>
                          <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-xs font-medium text-emerald-300 tabular-nums">
                            {cq.countryIds.length} {L('países', 'countries')}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                          <span>
                            {cq.mode === 'countries'
                              ? L('Países', 'Countries')
                              : cq.mode === 'capitals'
                              ? L('Capitales', 'Capitals')
                              : L('Ciudades', 'Cities')}
                          </span>
                          {best && (
                            <span className="flex items-center gap-1 text-amber-300">
                              <Trophy className="h-3 w-3" aria-hidden="true" />
                              {Math.round(best.scorePercent)}% · {formatDuration(best.durationMs)}
                            </span>
                          )}
                        </div>
                      </button>

                      {confirming ? (
                        <div className="ml-2 flex items-center gap-1">
                          <button
                            onClick={() => {
                              onDeleteCustomQuiz(cq.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-500"
                          >
                            {L('Borrar', 'Delete')}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg bg-white/10 px-2 py-1 text-xs text-slate-200 hover:bg-white/15"
                          >
                            {L('No', 'No')}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(cq.id)}
                          aria-label={L(`Eliminar ${cq.title}`, `Delete ${cq.title}`)}
                          title={L('Eliminar reto', 'Delete quiz')}
                          className="ml-2 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-500/20 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Presets por continente y subregión */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPresets.map((preset) => {
              const isSpainCCAA = preset.scope === 'spain-ccaa';
              const isSpainProv = preset.scope === 'spain-provinces';
              const count =
                selectedMode === 'cities'
                  ? getCitiesForRegion(preset).length
                  : isSpainCCAA || isSpainProv
                  ? getSpainSubdivisionsForRegion(preset).length
                  : getCountriesForRegion(preset).length;

              const unitLabel =
                selectedMode === 'cities'
                  ? L('ciudades', 'cities')
                  : selectedMode === 'capitals'
                  ? L('capitales', 'capitals')
                  : isSpainCCAA
                  ? L('CC. AA.', 'regions')
                  : isSpainProv
                  ? L('provincias', 'provinces')
                  : L('países', 'countries');

              const best =
                selectedMode !== 'explore'
                  ? getBestScore(scores, preset.id, selectedMode as PlayableQuizMode)
                  : null;

              const isCurrent = preset.id === activeRegionId;

              return (
                <button
                  key={preset.id}
                  onClick={() => onStartRegion(preset, selectedMode)}
                  className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                    isCurrent
                      ? 'border-sky-400/70 bg-sky-500/15'
                      : 'border-white/10 bg-surface-base/55 hover:border-white/25 hover:bg-surface-subtle/70'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white group-hover:text-sky-200">
                        {regionName(preset)}
                      </h3>
                      <span className="shrink-0 rounded-full border border-white/10 bg-surface-base px-2.5 py-0.5 text-xs font-medium text-sky-300 tabular-nums">
                        {count} {unitLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {regionDesc(preset)}
                    </p>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
                    {best ? (
                      <span className="flex items-center gap-1 font-semibold text-amber-300 tabular-nums">
                        <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                        {Math.round(best.scorePercent)}% · {formatDuration(best.durationMs)}
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        {selectedMode === 'explore' ? L('Modo libre', 'Free mode') : L('Sin marca aún', 'No record yet')}
                      </span>
                    )}
                    <span className="font-semibold text-sky-300 transition group-hover:translate-x-0.5">
                      {selectedMode === 'explore' ? L('Explorar →', 'Explore →') : L('Empezar →', 'Start →')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {filteredPresets.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-400">
              {L('No se encontraron regiones para', 'No regions found for')} "{search}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
