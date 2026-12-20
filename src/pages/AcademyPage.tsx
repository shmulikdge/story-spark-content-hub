import { useState } from 'react';
import { PlayCircle, Clock, BarChart, BookOpen, X, Check } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { usePublicVideos } from '@/hooks/usePublicContent';
import type { VideoCourse } from '@/types';
import { isPlayable } from '@/lib/video';
import { VideoPlayer, VideoWatchLink } from '@/components/site/VideoPlayer';
import { Modal } from '@/components/site/Modal';
import { Badge } from '@/components/site/Badge';

export function AcademyPage() {
  const { t, lang } = useLang();
  const { videos: videoCourses } = usePublicVideos();
  const [selectedVideo, setSelectedVideo] = useState<VideoCourse | null>(null);

  const levelColors = {
    beginner: 'success',
    intermediate: 'warning',
    advanced: 'error',
  } as const;

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      {/* Hero */}
      <div className="bg-gradient-to-b from-forest-800 to-forest-950 py-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <img src="https://images.pexels.com/photos/10914515/pexels-photo-10914515.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl md:text-5xl font-700 text-cream-50">{t.academy.title}</h1>
          <p className="text-cream-300 mt-3">{t.academy.subtitle}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Courses */}
        <div className="mb-8">
          <h2 className="section-title">{t.academy.coursesTitle}</h2>
          <p className="section-subtitle">{t.academy.coursesSub}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {videoCourses.map((course, i) => (
            <div
              key={course.id}
              className="group glass-card rounded-2xl overflow-hidden card-hover animate-fade-in-up"
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              <button onClick={() => setSelectedVideo(course)} className="block w-full text-start">
                <div className="relative aspect-video overflow-hidden">
                  <img src={course.thumbnail} alt={lang === 'he' ? course.titleHe : course.title} loading="lazy" width={640} height={360} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-forest-950/40 flex items-center justify-center">
                    <PlayCircle className="text-cream-50 group-hover:scale-110 transition-transform" size={48} />
                  </div>
                  <div className="absolute top-3 start-3 flex gap-2">
                    <span className="tag-pill bg-forest-950/70 text-cream-100 backdrop-blur-sm">
                      <Clock size={12} /> {course.duration}
                    </span>
                  </div>
                  {!isPlayable(course.embedUrl) && (
                    <span data-testid="coming-soon" className="absolute bottom-3 start-3 tag-pill bg-terra-500 text-white">{lang === 'he' ? 'בקרוב' : 'Coming soon'}</span>
                  )}
                  <div className="absolute top-3 end-3">
                    <Badge variant={levelColors[course.level]}>{t.academy[course.level]}</Badge>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-display text-base font-semibold text-forest-800 line-clamp-2 group-hover:text-forest-600 transition-colors">
                    {lang === 'he' ? course.titleHe : course.title}
                  </h3>
                  <p className="text-sm text-forest-500 mt-1 line-clamp-2">{lang === 'he' ? course.descriptionHe : course.description}</p>
                  <div className="mt-3 flex items-center gap-3 text-xs text-forest-400">
                    <span className="flex items-center gap-1"><BookOpen size={12} /> {course.lessons} {lang === 'he' ? 'שיעורים' : 'lessons'}</span>
                    <span className="flex items-center gap-1"><BarChart size={12} /> {t.academy[course.level]}</span>
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>

        {/* Features banner */}
        <div className="mt-16 grid sm:grid-cols-3 gap-6">
          {[
            { icon: PlayCircle, title: lang === 'he' ? 'וידאו HD' : 'HD Video', desc: lang === 'he' ? 'איכות גבוהה בכל מכשיר' : 'High quality on any device' },
            { icon: Check, title: lang === 'he' ? 'חינם לחלוטין' : 'Completely Free', desc: lang === 'he' ? 'ללא עלויות נסתרות' : 'No hidden costs' },
            { icon: BookOpen, title: lang === 'he' ? 'מומחים אמיתיים' : 'Real Experts', desc: lang === 'he' ? 'מדריכים מוסמכים' : 'Certified instructors' },
          ].map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={i} className="glass-card rounded-2xl p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-forest-100 flex items-center justify-center mx-auto mb-3">
                  <Icon className="text-forest-600" size={24} />
                </div>
                <h3 className="font-display font-semibold text-forest-800">{f.title}</h3>
                <p className="text-sm text-forest-500 mt-1">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Video modal */}
      <Modal open={!!selectedVideo} onClose={() => setSelectedVideo(null)} size="xl">
        {selectedVideo && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-semibold text-forest-800">
                {lang === 'he' ? selectedVideo.titleHe : selectedVideo.title}
              </h3>
              <button onClick={() => setSelectedVideo(null)} className="p-2 rounded-full hover:bg-cream-200">
                <X size={20} className="text-forest-600" />
              </button>
            </div>
            <div className="relative aspect-video rounded-xl overflow-hidden bg-forest-950">
              <VideoPlayer url={selectedVideo.embedUrl} title={lang === 'he' ? selectedVideo.titleHe : selectedVideo.title} lang={lang} />
            </div>
            <VideoWatchLink url={selectedVideo.embedUrl} lang={lang} />
            <p className="text-forest-600 mt-4">{lang === 'he' ? selectedVideo.descriptionHe : selectedVideo.description}</p>
            <div className="mt-4 flex items-center gap-4 text-sm text-forest-500">
              <span className="flex items-center gap-1"><Clock size={14} /> {selectedVideo.duration}</span>
              <span className="flex items-center gap-1"><BookOpen size={14} /> {selectedVideo.lessons} {lang === 'he' ? 'שיעורים' : 'lessons'}</span>
              <Badge variant={levelColors[selectedVideo.level]}>{t.academy[selectedVideo.level]}</Badge>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
