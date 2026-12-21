import { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, RotateCcw, Sparkles } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { useProducts } from '@/hooks/useProducts';
import { ProductGrid } from '@/components/site/ProductCard';
import { PetIcon } from '@/components/site/PetIcon';
import { PETS, type PetId } from '@/data/taxonomy';
import { forPet } from '@/lib/catalog';

export function QuizPage() {
  const { t, lang, dir } = useLang();
  const { products } = useProducts();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<{ pet?: PetId; need?: string; budget?: string }>({});
  const [showResults, setShowResults] = useState(false);

  const Arrow = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const BackArrow = dir === 'rtl' ? ChevronRight : ChevronLeft;

  const petOptions = PETS;

  const needOptions = [
    { id: 'food', emoji: '🍖', label: lang === 'he' ? 'מזון וחטיפים' : 'Food & Treats' },
    { id: 'toys', emoji: '🎾', label: lang === 'he' ? 'צעצועים ומשחק' : 'Toys & Play' },
    { id: 'beds', emoji: '🛏️', label: lang === 'he' ? 'מיטות ונוחות' : 'Beds & Comfort' },
    { id: 'grooming', emoji: '🧴', label: lang === 'he' ? 'טיפוח והיגיינה' : 'Grooming & Care' },
    { id: 'travel', emoji: '🦮', label: 'טיולים ונסיעות' },
  ];

  const budgetOptions = [
    { id: 'low', emoji: '💰', label: 'עד 50 ₪', range: [0, 50] },
    { id: 'mid', emoji: '💎', label: '50–150 ₪', range: [50, 150] },
    { id: 'high', emoji: '👑', label: 'מעל 150 ₪', range: [150, Infinity] },
  ];

  const steps = [
    { title: t.quiz.selectPet, options: petOptions.map((o) => ({ id: o.id, emoji: o.emoji, label: o.label })) },
    { title: t.quiz.selectNeeds, options: needOptions.map((o) => ({ id: o.id, emoji: o.emoji, label: o.label })) },
    { title: t.quiz.selectBudget, options: budgetOptions.map((o) => ({ id: o.id, emoji: o.emoji, label: o.label })) },
  ];

  const handleSelect = (stepIdx: number, value: string) => {
    if (stepIdx === 0) setAnswers((a) => ({ ...a, pet: value as PetId }));
    if (stepIdx === 1) setAnswers((a) => ({ ...a, need: value }));
    if (stepIdx === 2) setAnswers((a) => ({ ...a, budget: value }));
  };

  const canProceed = () => {
    if (step === 0) return !!answers.pet;
    if (step === 1) return !!answers.need;
    if (step === 2) return !!answers.budget;
    return false;
  };

  const handleNext = () => {
    if (step < 2) setStep(step + 1);
    else setShowResults(true);
  };

  const handleRestart = () => {
    setStep(0);
    setAnswers({});
    setShowResults(false);
  };

  // רק מוצרים שבאמת מתאימים לכל התשובות
  const range = budgetOptions.find((b) => b.id === answers.budget)?.range;
  const matchedProducts = forPet(products, answers.pet)
    .filter((p) => p.category === answers.need)
    .filter((p) => !range || (p.price !== null && p.price >= range[0]! && p.price <= range[1]!))
    .slice(0, 6);

  if (showResults) {
    return (
      <div className="pt-20 lg:pt-24 animate-fade-in">
        <div className="bg-gradient-to-b from-forest-800 to-forest-950 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-terra-500/20 text-terra-300 text-sm font-medium mb-4">
              <Sparkles size={16} /> {t.quiz.yourMatches}
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-700 text-cream-50">{t.quiz.resultsTitle}</h1>
            <p className="text-cream-300 mt-2">{t.quiz.resultsSub}</p>
            <button onClick={handleRestart} className="btn-accent mt-6">
              <RotateCcw size={16} /> {t.quiz.restart}
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {matchedProducts.length > 0 ? (
            <ProductGrid products={matchedProducts} />
          ) : (
            <p className="text-center text-forest-600">עדיין אין מוצרים שמתאימים לכל הבחירות. נסו תקציב או צורך אחר.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      <div className="bg-gradient-to-b from-forest-800 to-forest-950 py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl md:text-5xl font-700 text-cream-50">{t.quiz.title}</h1>
          <p className="text-cream-300 mt-3">{t.quiz.subtitle}</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === step ? 'w-12 bg-terra-500' : i < step ? 'w-8 bg-forest-500' : 'w-8 bg-cream-300'
              }`}
            />
          ))}
        </div>

        <p className="text-center text-sm text-forest-400 mb-4">
          {t.quiz.step} {step + 1} {t.quiz.of} {steps.length}
        </p>

        <h2 className="font-display text-2xl font-semibold text-forest-800 text-center mb-8">
          {steps[step].title}
        </h2>

        {/* Options */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {steps[step].options.map((option) => {
            const selected = step === 0 ? answers.pet === option.id : step === 1 ? answers.need === option.id : answers.budget === option.id;
            return (
              <button
                key={option.id}
                onClick={() => handleSelect(step, option.id)}
                className={`group p-6 rounded-2xl border-2 transition-all duration-300 text-center ${
                  selected
                    ? 'border-terra-500 bg-terra-50 scale-105'
                    : 'border-cream-200 bg-white/50 hover:border-forest-300 hover:bg-forest-50'
                }`}
              >
                <span className="mb-3 flex justify-center text-forest-600 transition-transform duration-300 group-hover:scale-110"><PetIcon id={option.id} size={34} /></span>
                <span className={`text-sm font-semibold ${selected ? 'text-terra-700' : 'text-forest-700'}`}>
                  {option.label}
                </span>
                {selected && (
                  <span className="mt-2 inline-flex w-6 h-6 rounded-full bg-terra-500 items-center justify-center animate-scale-in">
                    <Check size={14} className="text-white" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Nav buttons */}
        <div className="mt-8 flex items-center justify-between">
          <button
            onClick={() => step > 0 ? setStep(step - 1) : null}
            disabled={step === 0}
            className={`btn-outline ${step === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <BackArrow size={16} /> {t.quiz.back}
          </button>
          <button
            onClick={handleNext}
            disabled={!canProceed()}
            className={`btn-primary ${!canProceed() ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {step === 2 ? t.quiz.finish : t.quiz.next}
            <Arrow size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
