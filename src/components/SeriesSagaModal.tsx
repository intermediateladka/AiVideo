import React from 'react';
import { BookOpen, Play, Sparkles, X } from 'lucide-react';
import { CartoonEpisode } from '../studio/types';
import {
  MUSAFIR_CAFE_SERIES_ARC,
  SERIES_NAME,
  SeriesPartPlan,
  matchEpisodeToSeriesPart,
} from '../studio/seriesArc';

interface SeriesSagaModalProps {
  isOpen: boolean;
  isBusy: boolean;
  episodes: CartoonEpisode[];
  activeEpisodeId: string;
  onClose: () => void;
  onOpenEpisode: (episodeId: string) => void;
  onBuildSeriesPart: (part: SeriesPartPlan) => void;
}

export const SeriesSagaModal: React.FC<SeriesSagaModalProps> = ({
  isOpen,
  isBusy,
  episodes,
  activeEpisodeId,
  onClose,
  onOpenEpisode,
  onBuildSeriesPart,
}) => {
  if (!isOpen) return null;

  const builtCount = MUSAFIR_CAFE_SERIES_ARC.filter((part) =>
    episodes.some((ep) => matchEpisodeToSeriesPart(ep, part))
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#192442]/45 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="series-saga-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] bg-white border border-[#E2E6EC] rounded-xl shadow-xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#C83E2B]" />
              <h2 id="series-saga-title" className="font-display text-base font-bold text-[#111827]">
                {SERIES_NAME}
              </h2>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              {builtCount}/10 episodes ready · Every part opens with a 3s hook and ends on a next-part cliffhanger.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close 10-part series planner"
            className="p-1.5 rounded text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827] disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F6F7F9]">
          {MUSAFIR_CAFE_SERIES_ARC.map((part) => {
            const existing = episodes.find((ep) => matchEpisodeToSeriesPart(ep, part));
            const isCurrent = existing?.id === activeEpisodeId;

            return (
              <div
                key={part.partNumber}
                className={`bg-white border rounded-lg p-4 transition-colors ${
                  isCurrent ? 'border-[#C83E2B]' : 'border-[#E2E6EC]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-[#C83E2B]">
                        Part {part.partNumber} of 10
                      </span>
                      <span className="text-[11px] text-[#64748B]">· {part.subtitle}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#111827] mt-0.5">{part.title}</h3>
                  </div>

                  {existing ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        onOpenEpisode(existing.id);
                        onClose();
                      }}
                      className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold shrink-0 transition-colors ${
                        isCurrent
                          ? 'bg-[#192442] text-white'
                          : 'bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#111827] border border-[#CBD5E1]'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      {isCurrent ? 'Active in Studio' : `Open Part ${part.partNumber}`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onBuildSeriesPart(part)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#C83E2B] hover:bg-[#b03322] text-white text-xs font-semibold shrink-0 disabled:opacity-55"
                    >
                      <Sparkles className="w-3 h-3" />
                      {isBusy ? 'Building...' : `Build Part ${part.partNumber} + Voice`}
                    </button>
                  )}
                </div>

                <div className="mt-2.5 space-y-1.5 text-xs text-[#334155]">
                  <p>
                    <span className="font-semibold text-[#192442]">Opening Hook: </span>
                    {part.openingHook}
                  </p>
                  <p className="text-[#475569]">{part.storyBeat}</p>
                  <p className="border-l-2 border-[#C83E2B] pl-2.5 py-0.5 bg-[#FFF8F6] text-[#9A2E1E] font-medium">
                    {part.cliffhangerHook}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
