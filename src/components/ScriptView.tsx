import React, { useEffect, useState } from 'react';
import { Download, Mic, Sparkles, Upload, Wand2 } from 'lucide-react';
import { CartoonEpisode } from '../studio/types';
import { buildWordTimings, exportSrt, parseScriptToScenes } from '../studio/scriptParser';
import { triggerDownload } from '../studio/pythonSetupPack';

interface ScriptViewProps {
  episode: CartoonEpisode;
  voiceUrl: string | null;
  voiceName: string | null;
  voicedScenesCount: number;
  isGeneratingVoices: boolean;
  onReplaceScenes: (scenes: CartoonEpisode['scenes']) => void;
  onOpenAiStory: () => void;
  onGenerateVoices: () => void;
  onUploadVoice: (file: File) => void;
  onClearVoice: () => void;
  onNotify: (msg: string) => void;
}

export const ScriptView: React.FC<ScriptViewProps> = ({
  episode,
  voiceUrl,
  voiceName,
  voicedScenesCount,
  isGeneratingVoices,
  onReplaceScenes,
  onOpenAiStory,
  onGenerateVoices,
  onUploadVoice,
  onClearVoice,
  onNotify,
}) => {
  const [hindiText, setHindiText] = useState(
    episode.scenes.map((s) => s.narration).join('\n')
  );
  const [hinglishText, setHinglishText] = useState(
    episode.scenes.map((s) => s.caption).join('\n')
  );
  const [srtLanguage, setSrtLanguage] = useState<'hi' | 'en'>('hi');

  useEffect(() => {
    setHindiText(episode.scenes.map((s) => s.narration).join('\n'));
    setHinglishText(episode.scenes.map((s) => s.caption).join('\n'));
  }, [episode.id, episode.scenes]);

  const srtOutput = exportSrt(episode, srtLanguage === 'hi');
  const wordTimings = buildWordTimings(episode);

  const handleBuildScenes = () => {
    const generated = parseScriptToScenes(hindiText, hinglishText, episode.voiceTempo);
    if (generated.length === 0) {
      onNotify('Add at least one line of script before generating scenes.');
      return;
    }
    onReplaceScenes(generated);
    onNotify(`Generated ${generated.length} timed cartoon scenes from your script.`);
  };

  const handleDownloadSrt = () => {
    triggerDownload(
      new Blob(['\uFEFF' + srtOutput], { type: 'text/plain;charset=utf-8' }),
      `${episode.slug}.${srtLanguage === 'hi' ? 'hi' : 'en'}.srt`
    );
  };

  const handleDownloadWords = () => {
    const payload = wordTimings.map((w) => [w.start, w.duration, w.word]);
    triggerDownload(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      `${episode.slug}.words.json`
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111827] tracking-tight">
            Script, Voiceover & Subtitles
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Paste one scene per line to rebuild the storyboard, upload your Hindi voiceover MP3/WAV, or export SRT subtitles.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAiStory}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#C83E2B] text-xs font-semibold whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Story + Voice
          </button>
          <button
            type="button"
            onClick={handleBuildScenes}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-[#192442] hover:bg-[#24345e] text-white text-sm font-semibold whitespace-nowrap"
          >
            <Wand2 className="w-4 h-4" />
            Generate Scenes
          </button>
        </div>
      </div>

      {/* Built-in AI Voiceover + Optional Upload row */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-[#111827]">
            Cartoon Voiceover ({voiceUrl ? 'Custom audio override' : `${voicedScenesCount}/${episode.scenes.length} scenes voiced`})
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Built-in Hindi character voices synthesize automatically per scene for Play & Video Export. Optionally upload your own MP3/WAV track instead.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {!voiceUrl && (
            <button
              type="button"
              onClick={onGenerateVoices}
              disabled={isGeneratingVoices}
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md text-xs font-semibold whitespace-nowrap disabled:opacity-50 ${
                voicedScenesCount >= episode.scenes.length
                  ? 'border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#192442]'
                  : 'bg-[#C83E2B] hover:bg-[#b03322] text-white'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              {isGeneratingVoices
                ? 'Generating Voices...'
                : voicedScenesCount >= episode.scenes.length
                ? 'Refresh Hindi Voices'
                : 'Generate Hindi Voices'}
            </button>
          )}
          {voiceUrl ? (
            <>
              <span className="text-xs font-medium text-[#192442] max-w-[200px] truncate">
                {voiceName}
              </span>
              <button
                type="button"
                onClick={onClearVoice}
                className="h-9 px-3 text-xs font-medium rounded-md border border-[#CBD5E1] text-[#C83E2B] hover:bg-[#FEF2F2] whitespace-nowrap"
              >
                Remove
              </button>
            </>
          ) : null}
          <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-semibold text-[#192442] cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            {voiceUrl ? 'Replace Audio' : 'Upload MP3 / WAV'}
            <input
              type="file"
              accept="audio/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadVoice(file);
              }}
            />
          </label>
        </div>
      </div>

      {/* Script Editors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor="script-hindi" className="text-sm font-bold text-[#111827]">
              Hindi Narration (Devanagari)
            </label>
            <span className="text-xs text-[#64748B] font-mono-tabular">
              {hindiText.split(/\r?\n/).filter((l) => l.trim()).length} lines
            </span>
          </div>
          <p className="text-xs text-[#64748B]">
            One scene per line. Write numbers as Hindi words for clean TTS pronunciation.
          </p>
          <textarea
            id="script-hindi"
            rows={11}
            value={hindiText}
            onChange={(e) => setHindiText(e.target.value)}
            className="w-full p-3 text-sm leading-relaxed bg-[#F8FAFC] border border-[#CBD5E1] rounded-md font-sans"
          />
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor="script-hinglish" className="text-sm font-bold text-[#111827]">
              On-screen Captions (Hinglish)
            </label>
            <span className="text-xs text-[#64748B] font-mono-tabular">
              {hinglishText.split(/\r?\n/).filter((l) => l.trim()).length} lines
            </span>
          </div>
          <p className="text-xs text-[#64748B]">
            Matches each Hindi narration line to display inside the paper-strip captions.
          </p>
          <textarea
            id="script-hinglish"
            rows={11}
            value={hinglishText}
            onChange={(e) => setHinglishText(e.target.value)}
            className="w-full p-3 text-sm leading-relaxed bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
          />
        </div>
      </div>

      {/* Live SRT & words.json export */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold text-[#111827]">Timed Subtitles Preview</h2>
            <div className="inline-flex bg-[#F1F5F9] p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => setSrtLanguage('hi')}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  srtLanguage === 'hi' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                }`}
              >
                Hindi (.hi.srt)
              </button>
              <button
                type="button"
                onClick={() => setSrtLanguage('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  srtLanguage === 'en' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                }`}
              >
                Hinglish (.srt)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadSrt}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-md border border-[#CBD5E1] text-[#192442] hover:bg-[#F1F5F9] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download SRT
            </button>
            <button
              type="button"
              onClick={handleDownloadWords}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-md border border-[#CBD5E1] text-[#192442] hover:bg-[#F1F5F9] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              words.json ({wordTimings.length})
            </button>
          </div>
        </div>

        <pre className="p-4 rounded-md bg-[#111827] text-[#E2E8F0] text-xs font-mono leading-relaxed overflow-x-auto max-h-64 overflow-y-auto">
          {srtOutput}
        </pre>
      </div>
    </div>
  );
};
