import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';

interface AiStoryModalProps {
  isOpen: boolean;
  isBusy: boolean;
  onClose: () => void;
  onCreateStory: (topic: string, sceneCount: number, language: 'hinglish' | 'hi') => void;
}

const QUICK_IDEAS = [
  'Chintu ne Papa ka phone tod diya aur Golu par ilzaam lagaya',
  'Chintu aur Haunted Homework notebook jo raat ko bhaag gayi',
  'Chintu ne garmi mein poori family ki ice-cream chupke se kha li',
];

export const AiStoryModal: React.FC<AiStoryModalProps> = ({
  isOpen,
  isBusy,
  onClose,
  onCreateStory,
}) => {
  const [topic, setTopic] = useState('Chintu ne Papa ka phone tod diya aur chhupane ke liye naya bahana banaya');
  const [sceneCount, setSceneCount] = useState(5);
  const [language, setLanguage] = useState<'hinglish' | 'hi'>('hinglish');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || isBusy) return;
    onCreateStory(topic.trim(), sceneCount, language);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#192442]/45 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-story-title"
    >
      <div className="w-full max-w-lg bg-white border border-[#E2E6EC] rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
          <div>
            <h2 id="ai-story-title" className="font-display text-base font-bold text-[#111827]">
              Create New Cartoon with Voice
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Writes scenes, character poses, Hindi dialogue, and generates character voices automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close dialog"
            className="p-1.5 rounded text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827] disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor="ai-topic" className="block text-xs font-semibold text-[#334155] mb-1.5">
              Cartoon Story Idea (Hindi or Hinglish)
            </label>
            <textarea
              id="ai-topic"
              rows={3}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={isBusy}
              placeholder="e.g., Chintu ne Papa ka phone tod diya..."
              className="w-full p-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[#64748B]">Quick story ideas:</p>
            <div className="flex flex-col gap-1.5">
              {QUICK_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  disabled={isBusy}
                  onClick={() => setTopic(idea)}
                  className="text-left text-xs text-[#192442] hover:text-[#C83E2B] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E6EC] rounded px-3 py-1.5 transition-colors"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-scenes" className="block text-xs font-semibold text-[#334155] mb-1">
                Number of Scenes
              </label>
              <select
                id="ai-scenes"
                value={sceneCount}
                onChange={(e) => setSceneCount(Number(e.target.value))}
                disabled={isBusy}
                className="w-full h-9 px-2.5 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
              >
                <option value={4}>4 scenes (~25s)</option>
                <option value={5}>5 scenes (~32s)</option>
                <option value={6}>6 scenes (~40s)</option>
                <option value={7}>7 scenes (~48s)</option>
                <option value={8}>8 scenes (~65s)</option>
                <option value={10}>10 scenes (~85s)</option>
              </select>
            </div>
            <div>
              <label htmlFor="ai-caption-lang" className="block text-xs font-semibold text-[#334155] mb-1">
                Subtitle Language
              </label>
              <select
                id="ai-caption-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'hinglish' | 'hi')}
                disabled={isBusy}
                className="w-full h-9 px-2.5 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
              >
                <option value="hinglish">Hinglish captions + Hindi voice</option>
                <option value="hi">Hindi captions + Hindi voice</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#EEF1F5]">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className="h-9 px-4 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!topic.trim() || isBusy}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#C83E2B] hover:bg-[#b03322] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-55"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isBusy ? 'Creating Story & Voices...' : 'Create Cartoon with Voice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
