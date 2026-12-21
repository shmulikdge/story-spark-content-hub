import { useState, useEffect } from 'react';
import { BarChart3, Check, PawPrint } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { pollOptions } from '@/data/services';

const STORAGE_KEY = 'petboutique-poll-voted';

export function LivePoll() {
  const { t } = useLang();
  const [options, setOptions] = useState(() => pollOptions.map((o) => ({ ...o })));
  const [voted, setVoted] = useState<string | null>(null);
  const [animating, setAnimating] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) setVoted(stored);
  }, []);

  const totalVotes = options.reduce((sum, o) => sum + o.votes, 0);

  const handleVote = (optionId: string) => {
    if (voted) return;
    setVoted(optionId);
    localStorage.setItem(STORAGE_KEY, optionId);
    setAnimating(optionId);
    setOptions((prev) => prev.map((o) => o.id === optionId ? { ...o, votes: o.votes + 1 } : o));
    setTimeout(() => setAnimating(null), 600);
  };

  return (
    <div className="glass-card rounded-3xl p-6 md:p-8">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-full bg-terra-100 flex items-center justify-center">
          <BarChart3 className="text-terra-600" size={20} />
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold text-forest-800">{t.poll.question}</h3>
          <p className="text-sm text-forest-500">{t.home.livePollSubtitle}</p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {options.map((option) => {
          const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
          const isSelected = voted === option.id;
          const hasVoted = voted !== null;

          return (
            <button
              key={option.id}
              onClick={() => handleVote(option.id)}
              disabled={hasVoted}
              className={`w-full text-start rounded-2xl border-2 transition-all duration-300 overflow-hidden relative group ${
                isSelected
                  ? 'border-terra-500 bg-terra-50'
                  : hasVoted
                  ? 'border-cream-200 bg-cream-50'
                  : 'border-cream-200 bg-white/50 hover:border-forest-300 hover:bg-forest-50 cursor-pointer'
              }`}
            >
              {/* Progress bar fill */}
              {hasVoted && (
                <div
                  className={`absolute inset-0 bg-forest-100 transition-all duration-700 ease-out ${
                    animating === option.id ? 'animate-[fadeIn_0.6s_ease-out]' : ''
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              )}
              <div className="relative flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <PawPrint size={22} strokeWidth={1.5} className="text-forest-500" aria-hidden />
                  <span className={`font-semibold text-sm ${isSelected ? 'text-terra-700' : 'text-forest-700'}`}>
                    {option.label}
                  </span>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-terra-500 flex items-center justify-center animate-scale-in">
                      <Check size={12} className="text-white" />
                    </span>
                  )}
                </div>
                {hasVoted && (
                  <span className="text-sm font-bold text-forest-600">
                    {percentage.toFixed(1)}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-sm text-forest-500">
          {voted ? (
            <span className="text-terra-600 font-semibold flex items-center gap-1">
              <Check size={14} /> {t.poll.thankYou}
            </span>
          ) : (
            <span>{t.poll.totalVotes}: {totalVotes.toLocaleString()}</span>
          )}
        </p>
        {voted && (
          <p className="text-xs text-forest-400">{t.poll.totalVotes}: {totalVotes.toLocaleString()}</p>
        )}
      </div>
    </div>
  );
}
