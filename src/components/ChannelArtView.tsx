import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { CartoonEpisode } from '../studio/types';
import {
  renderChannelAvatar,
  renderChannelBanner,
  renderContactSheet,
} from '../studio/channelArtRenderer';
import { triggerDownload } from '../studio/pythonSetupPack';

interface ChannelArtViewProps {
  episode: CartoonEpisode;
}

export const ChannelArtView: React.FC<ChannelArtViewProps> = ({ episode }) => {
  const [title, setTitle] = useState('चिंटू की गली');
  const [tagline, setTagline] = useState('मस्ती भरी हिंदी कहानियाँ');
  const avatarRef = useRef<HTMLCanvasElement | null>(null);
  const bannerRef = useRef<HTMLCanvasElement | null>(null);
  const sheetRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const aCtx = avatarRef.current?.getContext('2d');
    if (aCtx) renderChannelAvatar(aCtx, 500);
  }, []);

  useEffect(() => {
    const bCtx = bannerRef.current?.getContext('2d');
    if (bCtx) renderChannelBanner(bCtx, title, tagline, 1280, 720);
  }, [title, tagline]);

  useEffect(() => {
    if (sheetRef.current) renderContactSheet(sheetRef.current, episode);
  }, [episode]);

  const exportAvatar = () => {
    const c = document.createElement('canvas');
    c.width = 1000;
    c.height = 1000;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    renderChannelAvatar(ctx, 1000);
    c.toBlob((blob) => {
      if (blob) triggerDownload(blob, 'Chintu-Avatar-1000.png');
    }, 'image/png');
  };

  const exportBanner = () => {
    const c = document.createElement('canvas');
    c.width = 2560;
    c.height = 1440;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    renderChannelBanner(ctx, title, tagline, 2560, 1440);
    c.toBlob((blob) => {
      if (blob) triggerDownload(blob, 'Chintu-Banner-2560x1440.png');
    }, 'image/png');
  };

  const exportSheet = () => {
    sheetRef.current?.toBlob(
      (blob) => {
        if (blob) triggerDownload(blob, `${episode.slug}-contact-sheet.jpg`);
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="border-b border-[#E2E6EC] pb-5">
        <h1 className="font-display text-2xl font-bold text-[#111827] tracking-tight">
          Channel Art & Story Contact Sheet
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Browser port of <code className="font-mono">channel_art.py</code> and <code className="font-mono">grid()</code> — download crisp avatar, YouTube banner, and episode contact sheet.
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="art-title" className="block text-xs font-semibold text-[#475569] mb-1">
            Channel Banner Title
          </label>
          <input
            id="art-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="art-tagline" className="block text-xs font-semibold text-[#475569] mb-1">
            Banner Tagline
          </label>
          <input
            id="art-tagline"
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
          />
        </div>
      </div>

      {/* Avatar + Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-stretch">
        <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#111827]">Channel Avatar</h2>
            <p className="text-xs text-[#64748B]">1000 × 1000 PNG</p>
          </div>
          <canvas
            ref={avatarRef}
            width={500}
            height={500}
            className="w-full max-w-[240px] aspect-square mx-auto rounded-full border border-[#E2E6EC]"
          />
          <button
            type="button"
            onClick={exportAvatar}
            className="w-full inline-flex items-center justify-center gap-2 h-9 px-4 rounded-md bg-[#192442] hover:bg-[#24345e] text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Download Avatar PNG
          </button>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#111827]">YouTube Channel Banner</h2>
              <p className="text-xs text-[#64748B]">2560 × 1440 PNG</p>
            </div>
            <button
              type="button"
              onClick={exportBanner}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-md bg-[#192442] hover:bg-[#24345e] text-white text-xs font-semibold whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download Banner PNG
            </button>
          </div>
          <canvas
            ref={bannerRef}
            width={1280}
            height={720}
            className="w-full aspect-video rounded-md border border-[#E2E6EC]"
          />
        </div>
      </div>

      {/* Episode Contact Sheet */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              Episode Contact Sheet — {episode.title}
            </h2>
            <p className="text-xs text-[#64748B]">
              {episode.scenes.length} scene snapshots for quick visual QA before export
            </p>
          </div>
          <button
            type="button"
            onClick={exportSheet}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-md border border-[#CBD5E1] text-[#192442] hover:bg-[#F1F5F9] text-xs font-semibold whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download Grid JPG
          </button>
        </div>
        <div className="overflow-x-auto">
          <canvas
            ref={sheetRef}
            className="max-w-full h-auto rounded-md border border-[#E2E6EC]"
          />
        </div>
      </div>
    </div>
  );
};
