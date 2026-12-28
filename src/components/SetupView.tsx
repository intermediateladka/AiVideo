import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FolderArchive } from 'lucide-react';
import { CartoonEpisode } from '../studio/types';
import { buildPythonSetupFiles, downloadSetupZip, triggerDownload } from '../studio/pythonSetupPack';

interface SetupViewProps {
  episode: CartoonEpisode;
  onNotify: (msg: string) => void;
}

export const SetupView: React.FC<SetupViewProps> = ({ episode, onNotify }) => {
  const files = useMemo(() => buildPythonSetupFiles(episode), [episode]);
  const [selectedPath, setSelectedPath] = useState(files[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) || files[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      onNotify(`Copied ${activeFile.path}`);
    } catch {
      onNotify('Select the text manually to copy.');
    }
  };

  const handleDownloadFile = () => {
    const basename = activeFile.path.split('/').pop() || activeFile.path;
    triggerDownload(new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' }), basename);
  };

  const handleDownloadZip = async () => {
    await downloadSetupZip(episode);
    onNotify(`Downloaded ${episode.slug}-python-setup.zip`);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111827] tracking-tight">
            Clean Python & FFmpeg Setup
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Download a ready-to-run, cross-platform cartoon pipeline pre-loaded with your active episode ({episode.title}).
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadZip}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-[#C83E2B] hover:bg-[#b03322] text-white text-sm font-semibold whitespace-nowrap shrink-0"
        >
          <FolderArchive className="w-4 h-4" />
          Download Setup (.zip)
        </button>
      </div>

      {/* Quick Start Commands */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="min-w-0">
          <p className="font-semibold text-[#111827] mb-1">1. Install dependencies</p>
          <code className="block bg-[#F1F5F9] text-[#192442] px-3 py-2 rounded font-mono [font-variant-ligatures:none] overflow-x-auto whitespace-nowrap">
            pip install -r requirements.txt
          </code>
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-[#111827] mb-1">2. Generate Hindi voiceover</p>
          <code className="block bg-[#F1F5F9] text-[#192442] px-3 py-2 rounded font-mono [font-variant-ligatures:none] overflow-x-auto whitespace-nowrap">
            python engine/narrator.py episodes/{episode.slug}.json
          </code>
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-[#111827] mb-1">3. Render 1080×1920 MP4</p>
          <code className="block bg-[#F1F5F9] text-[#192442] px-3 py-2 rounded font-mono [font-variant-ligatures:none] overflow-x-auto whitespace-nowrap">
            python make_video.py episodes/{episode.slug}.json --render
          </code>
        </div>
      </div>

      {/* File Browser */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg grid grid-cols-1 lg:grid-cols-[260px_1fr] overflow-hidden">
        <div className="border-b lg:border-b-0 lg:border-r border-[#E2E6EC] divide-y divide-[#EEF1F5]">
          {files.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-4 py-3 transition-colors ${
                  active ? 'bg-[#F1F4F9]' : 'hover:bg-[#F8FAFC]'
                }`}
              >
                <p className={`text-xs font-mono font-semibold truncate ${active ? 'text-[#192442]' : 'text-[#334155]'}`}>
                  {file.path}
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5 truncate">{file.title}</p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col min-w-0">
          <div className="px-4 py-3 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#111827]">{activeFile.title}</p>
              <p className="text-xs text-[#64748B]">{activeFile.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleDownloadFile}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-[#CBD5E1] text-[#192442] hover:bg-[#F1F5F9] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
            </div>
          </div>
          <pre className="p-4 bg-[#111827] text-[#E2E8F0] text-xs font-mono [font-variant-ligatures:none] leading-relaxed overflow-auto min-h-[360px] max-h-[540px] flex-1">
            {activeFile.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
