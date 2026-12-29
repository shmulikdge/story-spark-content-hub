import { useState } from 'react';
import { formatDuration } from "@/lib/format";
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { PlayCircle, Clock, BarChart, BookOpen, X, Info } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { usePublicVideos } from '@/hooks/usePublicContent';
import type { VideoCourse } from '@/types';
import { VideoPlayer } from '@/components/site/VideoPlayer';
import { Modal } from '@/components/site/Modal';
import { Badge } from '@/components/site/Badge';
import { CatalogToolbar, EmptyCatalog } from '@/components/catalog/CatalogToolbar';
import {
  LEVELS, LEVEL_LABEL, PET_GROUPS, contentStatus, displayDescription, displayThumbnail, displayTitle, filterAcademy,
  hasActiveAcademyFilters, lessonCount, petCounts, type AcademyFilters, type AcademySort, type PetGroup,
} from '@/lib/academy';

const levelColors = { beginner: 'success', intermediate: 'warning', advanced: 'error' } as const;

function Card({ v, lang, i, onPlay }: { v: VideoCourse; lang: string; i: number; onPlay?: (v: VideoCourse) => void }) {
  const soon = contentStatus(v) === 'soon';
  const title = displayTitle(v, lang);
  const body = (
    <>
      <div className="relative aspect-video overflow-hidden bg-forest-100">
        <img src={displayThumbnail(v)} alt={title} loading="lazy" width={640} height={360} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
        <div className="absolute inset-0 bg-forest-950/40 flex items-center justify-center">
          <PlayCircle className="text-cream-50 group-hover:scale-110 transition-transform" size={48} />
        </div>
        {v.duration && (
          <span className="absolute top-3 start-3 tag-pill bg-forest-950/70 text-cream-100 backdrop-blur-sm"><Clock size={12} /> {formatDuration(v.duration)}</span>
        )}
        {soon && <span data-testid="coming-soon" className="absolute bottom-3 start-3 tag-pill bg-terra-500 text-white">{lang === 'he' ? 'בקרוב' : 'Coming soon'}</span>}
        <div className="absolute top-3 end-3"><Badge variant={levelColors[v.level]}>{LEVEL_LABEL[v.level]}</Badge></div>
      </div>
      <div className="p-5">
        <h3 className="font-display text-base font-semibold text-forest-800 line-clamp-2 group-hover:text-forest-600 transition-colors">{title}</h3>
        <p className="text-sm text-forest-500 mt-1 line-clamp-2">{displayDescription(v, lang)}</p>
        <div className="mt-3 flex items-center gap-3 text-xs text-forest-400">
          {v.kind === 'course' && <span className="flex items-center gap-1"><BookOpen size={12} /> {lessonCount(v)} {lang === 'he' ? 'שיעורים' : 'lessons'}</span>}
          <span className="flex items-center gap-1"><BarChart size={12} /> {LEVEL_LABEL[v.level]}</span>
        </div>
      </div>
    </>
  );
  const cls = 'group glass-card rounded-2xl overflow-hidden card-hover animate-fade-in-up block w-full text-start';
  const style = { animationDelay: `${Math.min(i, 8) * 0.06}s` };
  return v.kind === 'course' ? (
    <Link to="/academy/$slug" params={{ slug: v.slug }} className={cls} style={style}>{body}</Link>
  ) : (
    <button type="button" onClick={() => onPlay?.(v)} className={cls} style={style}>{body}</button>
  );
}

export function AcademyPage() {
  const { lang } = useLang();
  const { videos } = usePublicVideos();
  const search = useSearch({ from: '/academy/' }) as AcademyFilters;
  const navigate = useNavigate({ from: '/academy/' });
  const [selected, setSelected] = useState<VideoCourse | null>(null);

  const set = (patch: Partial<AcademyFilters>) => navigate({ search: (prev: AcademyFilters) => ({ ...prev, ...patch }), replace: true });
  const reset = () => navigate({ search: {}, replace: true });

  const shown = filterAcademy(videos, search, lang);
  const courses = shown.filter((v) => v.kind === 'course');
  const standalone = shown.filter((v) => v.kind === 'video');
  const counts = petCounts(videos, search, lang);
  const statusCount = (s: 'ready' | 'soon') => filterAcademy(videos, { ...search, status: undefined }, lang).filter((v) => contentStatus(v) === s).length;
  const levelCount = (l: string) => filterAcademy(videos, { ...search, level: undefined }, lang).filter((v) => v.level === l).length;
  const hasVideos = videos.some((v) => v.kind === 'video');

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      <div className="bg-gradient-to-b from-forest-800 to-forest-950 py-16 relative overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl md:text-5xl font-700 text-cream-50">אקדמיה וסרטוני הדרכה</h1>
          <p className="text-cream-300 mt-3">קורסים ומדריכי וידאו לאילוף, טיפוח ובריאות חיות מחמד.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <CatalogToolbar
          search={search.q ?? ''}
          onSearch={(q) => set({ q: q.trim() || undefined })}
          searchPlaceholder="חיפוש קורס או סרטון..."
          searchLabel="חיפוש באקדמיה"
          categoriesLabel="סינון לפי חיה"
          categories={PET_GROUPS.map((g) => ({ id: g.id, label: g.label, count: counts[g.id] }))}
          category={search.pet ?? 'all'}
          onCategory={(id) => set({ pet: id as PetGroup | undefined })}
          chipGroups={[
            ...(hasVideos ? [{ key: 'kind', label: 'סוג', value: search.kind, onChange: (id?: string) => set({ kind: id as AcademyFilters['kind'] }), options: [{ id: 'course', label: 'קורסים ומדריכים' }, { id: 'video', label: 'סרטונים בודדים' }] }] : []),
            { key: 'level', label: 'רמה', value: search.level, onChange: (id) => set({ level: id as AcademyFilters['level'] }), options: LEVELS.map((l) => ({ id: l, label: LEVEL_LABEL[l], count: levelCount(l) })) },
            { key: 'status', label: 'זמינות', value: search.status, onChange: (id) => set({ status: id as AcademyFilters['status'] }), options: [{ id: 'ready', label: 'זמין', count: statusCount('ready') }, { id: 'soon', label: 'בקרוב', count: statusCount('soon') }] },
          ]}
          sort={{ value: search.sort ?? 'default', onChange: (id) => set({ sort: id === 'default' ? undefined : (id as AcademySort) }), options: [{ id: 'default', label: 'ברירת מחדל' }, { id: 'level', label: 'רמה: מהקל לקשה' }, { id: 'title', label: 'שם (א-ת)' }] }}
          hasActiveFilters={hasActiveAcademyFilters(search)}
          onReset={reset}
          resultCount={shown.length}
        />

        {shown.length === 0 ? (
          <EmptyCatalog onReset={reset} />
        ) : (
          <>
            {courses.length > 0 && (
              <section aria-labelledby="courses-h">
                <h2 id="courses-h" className="section-title mb-6">קורסים ומדריכים <span className="text-base text-forest-400">({courses.length})</span></h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{courses.map((v, i) => <Card key={v.id} v={v} lang={lang} i={i} />)}</div>
              </section>
            )}
            {standalone.length > 0 && (
              <section aria-labelledby="videos-h">
                <h2 id="videos-h" className="section-title mb-6">סרטונים בודדים <span className="text-base text-forest-400">({standalone.length})</span></h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{standalone.map((v, i) => <Card key={v.id} v={v} lang={lang} i={i} onPlay={setSelected} />)}</div>
              </section>
            )}
          </>
        )}

        <p data-testid="academy-disclaimer" className="flex items-start gap-2 rounded-xl bg-cream-100 p-4 text-sm text-forest-600">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span>הסרטונים המוטמעים כאן שייכים ליוצרים שלהם ב-YouTube. הצפייה וההפעלה מתבצעות ב-YouTube, והצגתם באתר אינה מעידה על תמיכה, חסות או שיתוף פעולה רשמי מצד היוצרים.</span>
        </p>
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} size="xl">
        {selected && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-semibold text-forest-800">{displayTitle(selected, lang)}</h3>
              <button onClick={() => setSelected(null)} aria-label="סגירה" className="p-2 rounded-full hover:bg-cream-200"><X size={20} className="text-forest-600" /></button>
            </div>
            <VideoPlayer url={selected.embedUrl} title={displayTitle(selected, lang)} lang={lang} creatorName={selected.creatorName} sourceUrl={selected.sourceUrl} />
            <p className="text-forest-600 mt-4">{displayDescription(selected, lang)}</p>
            <div className="mt-4 flex items-center gap-4 text-sm text-forest-500">
              {selected.duration && <span className="flex items-center gap-1"><Clock size={14} /> {formatDuration(selected.duration)}</span>}
              <Badge variant={levelColors[selected.level]}>{LEVEL_LABEL[selected.level]}</Badge>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
