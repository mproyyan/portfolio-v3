import { useMemo, useState } from 'react';

export interface GardenNoteItem {
  id: string;
  title: string;
  description: string;
  planted: string;
  tended?: string;
  stage: 'seedling' | 'budding' | 'evergreen';
  tags: string[];
}

interface Props {
  notes: GardenNoteItem[];
}

export default function GardenFilter({ notes }: Props) {
  const [stage, setStage] = useState<'all' | GardenNoteItem['stage']>('all');
  const [activeTag, setActiveTag] = useState<string>('all');
  const [query, setQuery] = useState('');

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((note) => {
      if (stage !== 'all' && note.stage !== stage) return false;
      if (activeTag !== 'all' && !note.tags.includes(activeTag)) return false;
      if (q) {
        const hay = `${note.title} ${note.description} ${note.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notes, stage, activeTag, query]);

  return (
    <div className="space-y-10">
      <div className="space-y-4 border-y border-dotted border-[#27272a] py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-5 text-sm">
            {(['all', 'seedling', 'budding', 'evergreen'] as const).map((s) => {
              const active = stage === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStage(s)}
                  className={`cursor-pointer transition-colors ${
                    active ? 'font-medium text-white' : 'text-[#71717a] hover:text-white'
                  }`}
                >
                  {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              );
            })}
          </div>

          <label className="relative block sm:w-64">
            <span className="sr-only">Filter notes</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full border-b border-[#27272a] bg-transparent py-1.5 font-mono text-xs text-white placeholder-[#52525b] transition-colors focus:border-white focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setActiveTag('all')}
            className={`cursor-pointer transition-colors ${
              activeTag === 'all' ? 'text-white' : 'text-[#52525b] hover:text-[#a1a1aa]'
            }`}
          >
            #all
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag === activeTag ? 'all' : tag)}
              className={`cursor-pointer transition-colors ${
                activeTag === tag ? 'text-white' : 'text-[#52525b] hover:text-[#a1a1aa]'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 font-mono text-sm text-[#71717a]">No notes match this filter yet.</p>
      ) : (
        <ul className="divide-y divide-dotted divide-[#27272a]">
          {filtered.map((note) => (
            <li key={note.id}>
              <a href={`/garden/${note.id}`} className="group block py-7 transition-colors">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                  <div className="flex items-baseline gap-4">
                    <span className="w-20 shrink-0 font-mono text-[11px] text-[#71717a]">
                      {note.stage}
                    </span>
                    <h2 className="font-sans text-lg font-medium tracking-[-0.02em] text-[#e4e4e7] transition-colors group-hover:text-white sm:text-xl">
                      {note.title}
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-[#71717a]">
                    {note.tended ? `tended ${note.tended}` : `planted ${note.planted}`}
                  </span>
                </div>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a1a1aa] sm:pl-24">
                  {note.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-[#52525b] sm:pl-24">
                  {note.tags.map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
