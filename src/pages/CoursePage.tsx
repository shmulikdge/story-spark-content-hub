import { RecommendedProducts } from '@/components/site/RecommendedProducts';
import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, PlayCircle } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { usePublicVideos } from '@/hooks/usePublicContent';
import { VideoPlayer } from '@/components/site/VideoPlayer';
import { Badge } from '@/components/site/Badge';
import { LEVEL_LABEL, displayDescription, displayTitle, isLessonReady, lessonAttribution } from '@/lib/academy';

export function CoursePage() {
  const { lang } = useLang();
  const { slug } = useParams({ from: '/academy/$slug' });
  const { lesson: lessonParam } = useSearch({ from: '/academy/$slug' });
  const navigate = useNavigate({ from: '/academy/$slug' });
  const { videos, isLoading } = usePublicVideos();
  const course = videos.find((v) => v.slug === slug && v.kind === 'course');

  const back = (
    <Link to="/academy" className="inline-flex items-center gap-1 text-sm font-semibold text-forest-600 hover:text-forest-800">
      <ArrowRight size={16} aria-hidden /> חזרה לאקדמיה
    </Link>
  );

  if (!course) {
    return (
      <div className="pt-28 pb-20 max-w-3xl mx-auto px-4 text-center">
        <h1 className="font-display text-2xl text-forest-800 mb-4">{isLoading ? 'טוען...' : 'הקורס לא נמצא'}</h1>
        {back}
      </div>
    );
  }

  const lessons = course.lessonList;
  const index = Math.min(Math.max((lessonParam ?? 1) - 1, 0), Math.max(lessons.length - 1, 0));
  const current = lessons[index];
  const go = (i: number) => navigate({ search: { lesson: i + 1 }, replace: true, resetScroll: false });
  const title = displayTitle(course, lang);
  const { creatorName, sourceUrl } = lessonAttribution(current, course);

  return (
    <div className="pt-24 pb-16 animate-fade-in">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-forest-500">
          {back}
          <span aria-hidden>/</span>
          <span className="text-forest-700">{title}</span>
        </nav>

        <header className="mb-6">
          <h1 className="font-display text-3xl font-700 text-forest-800">{title}</h1>
          <p className="mt-2 text-forest-600">{displayDescription(course, lang)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-forest-500">
            <Badge variant={course.level === 'beginner' ? 'success' : course.level === 'intermediate' ? 'warning' : 'error'}>{LEVEL_LABEL[course.level]}</Badge>
            {course.creatorName && <span>יוצר: {course.creatorName}</span>}
            {lessons.length > 0 && <span>{lessons.length} שיעורים</span>}
          </div>
        </header>

        {lessons.length === 0 ? (
          <div data-testid="course-empty" className="glass-card rounded-2xl p-10 text-center text-forest-600">שיעורי הקורס יעלו בקרוב.</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <main>
              <VideoPlayer
                key={`${course.id}-${index}`}
                youtubeId={isLessonReady(current!) ? current!.youtubeId : undefined}
                title={`${title}: ${current!.title}`}
                lang={lang}
                creatorName={creatorName}
                sourceUrl={sourceUrl}
              />
              <h2 className="mt-5 font-display text-xl font-semibold text-forest-800">{index + 1}. {current!.title}</h2>
              {current!.summary && <p className="mt-2 text-forest-600">{current!.summary}</p>}
              <div className="mt-5 flex items-center justify-between gap-3">
                <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className="btn-outline text-sm disabled:opacity-40">
                  <ChevronRight size={16} aria-hidden /> השיעור הקודם
                </button>
                <button type="button" disabled={index >= lessons.length - 1} onClick={() => go(index + 1)} className="btn-primary text-sm disabled:opacity-40">
                  השיעור הבא <ChevronLeft size={16} aria-hidden />
                </button>
              </div>
            </main>

            <aside aria-label="תוכן הקורס" className="glass-card h-fit rounded-2xl p-4 lg:sticky lg:top-24">
              <h2 className="mb-3 font-display text-lg font-semibold text-forest-800">תוכן הקורס</h2>
              <ol className="space-y-1">
                {lessons.map((l, i) => (
                  <li key={l.order}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={i === index ? 'true' : undefined}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm transition-colors ${i === index ? 'bg-forest-700 text-white' : 'text-forest-700 hover:bg-cream-100'}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/10 text-xs font-bold">{i + 1}</span>
                      <span className="flex-1 line-clamp-2">{l.title}</span>
                      {!isLessonReady(l) ? (
                        <span className="text-xs opacity-80">בקרוב</span>
                      ) : l.duration ? (
                        <span className="flex items-center gap-1 text-xs opacity-80"><Clock size={12} aria-hidden /> {l.duration}</span>
                      ) : (
                        <PlayCircle size={14} aria-hidden className="opacity-70" />
                      )}
                    </button>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        )}
        <RecommendedProducts pet={course.category} text={`${course.titleHe} ${course.descriptionHe}`} />
      </div>
    </div>
  );
}
