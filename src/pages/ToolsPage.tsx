import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { GrowthShell } from "@/components/site/GrowthShell";
import { ProductGrid } from "@/components/site/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { dailyFeeding, humanAge, type Activity, type DogSize, type FoodType } from "@/lib/petCalc";
import { pickForSlots, select } from "@/lib/curation";
import type { PageLang } from "@/data/legal";
import type { Product } from "@/types/product";

export const TOOLS_COPY = {
  he: {
    title: "מחשבוני חיות מחמד", intro: "מחשבון גיל וכמות האכלה יומית משוערת לכלב ולחתול, ובסוף כל תוצאה כמה מוצרים שמתאימים.", home: "דף הבית",
    ageTitle: "מחשבון גיל בשנות אדם", feedTitle: "מחשבון כמות האכלה יומית",
    pet: "חיית מחמד", dog: "כלב", cat: "חתול", size: "גודל הכלב", sizes: { small: "קטן (עד 10 ק״ג)", medium: "בינוני (10–25 ק״ג)", large: "גדול (מעל 25 ק״ג)" } as Record<DogSize, string>,
    age: "גיל בשנים", weight: "משקל בק״ג", activity: "רמת פעילות", acts: { low: "נמוכה / מעוכב", normal: "רגילה", high: "גבוהה / ספורטיבי" } as Record<Activity, string>,
    food: "סוג מזון", foods: { dry: "יבש", wet: "רטוב" } as Record<FoodType, string>,
    ageResult: (n: number) => `בערך ${n} שנות אדם`, invalidAge: "הזינו גיל בין 0 ל-30.", invalidWeight: "הזינו משקל בין 0.5 ל-100 ק״ג.",
    feedResult: (k1: number, k2: number, g1: number, g2: number, f: string) => `בערך ${k1}–${k2} קק״ל ליום, כ-${g1}–${g2} גרם ${f} ביום`,
    note: "אלה הערכות כלליות בלבד. צרכי האכלה משתנים לפי גזע, עיקור, מצב בריאותי וסוג המזון. התייעצו עם וטרינר לפני שינוי תזונה, ובדקו את הוראות היצרן על האריזה.",
    recs: "מוצרים שמתאימים", recsFood: "מזון וקערות לפי הגודל שבחרתם", seeAll: "לכל המוצרים בחנות", disclosure: "קישורי שותפים: ייתכן שנקבל עמלה ללא עלות נוספת עבורכם.",
    ageNote: "החישוב משוער ומבוסס על שנה ראשונה = 15, שנייה = 9 נוספות, ואז 4–6 שנות אדם בכל שנה לפי גודל.",
  },
  en: {
    title: "Pet calculators", intro: "A pet age calculator and an estimated daily feeding calculator for dogs and cats, with a few matching products under each result.", home: "Home",
    ageTitle: "Pet age in human years", feedTitle: "Daily feeding calculator",
    pet: "Pet", dog: "Dog", cat: "Cat", size: "Dog size", sizes: { small: "Small (up to 10 kg)", medium: "Medium (10–25 kg)", large: "Large (over 25 kg)" } as Record<DogSize, string>,
    age: "Age in years", weight: "Weight in kg", activity: "Activity level", acts: { low: "Low / neutered", normal: "Normal", high: "High / athletic" } as Record<Activity, string>,
    food: "Food type", foods: { dry: "Dry", wet: "Wet" } as Record<FoodType, string>,
    ageResult: (n: number) => `About ${n} human years`, invalidAge: "Enter an age between 0 and 30.", invalidWeight: "Enter a weight between 0.5 and 100 kg.",
    feedResult: (k1: number, k2: number, g1: number, g2: number, f: string) => `About ${k1}–${k2} kcal per day, roughly ${g1}–${g2} g of ${f} food per day`,
    note: "These are general estimates only. Needs vary by breed, neutering, health and the food itself. Check with your vet before changing a diet and follow the food's label.",
    recs: "Products that fit", recsFood: "Food and bowls matched to your dog's size", seeAll: "Browse all products", disclosure: "Affiliate links: we may earn a commission at no extra cost to you.",
    ageNote: "Estimate: year one = 15, year two = 9 more, then 4–6 human years per year depending on size.",
  },
} as const;

const input = "w-full rounded-xl border border-forest-200 bg-white px-3 py-2 text-forest-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-terra-500";
const card = "rounded-2xl border border-forest-100 bg-white p-5 shadow-sm";

function Recs({ lang, pet, size, products, foodFirst }: { lang: PageLang; pet: "dogs" | "cats"; size?: DogSize; products: Product[]; foodFirst?: boolean }) {
  const c = TOOLS_COPY[lang];
  const picks = useMemo(() => {
    const base = { pet, ...(size ? { size } : {}) } as const;
    const slots = foodFirst
      ? [{ ...base, category: "food" }, { ...base, category: "food", sub: "bowls" }, { ...base }]
      : [{ ...base, category: "beds" }, { ...base, category: "toys" }, { ...base }];
    let out = pickForSlots(products, slots);
    if (out.length < 2) out = select(products, { pet }).slice(0, 3);
    return out.slice(0, 3);
  }, [products, pet, size, foodFirst]);
  if (picks.length === 0) return null;
  return (
    <div className="mt-5 border-t border-forest-100 pt-5" data-testid="tool-recs">
      <h3 className="font-semibold text-forest-800 mb-3">{foodFirst ? c.recsFood : c.recs}</h3>
      <ProductGrid products={picks} />
      <p className="mt-3 text-xs text-forest-500">{c.disclosure}</p>
      <Link to="/shop" search={{ pet }} className="mt-2 inline-block text-sm font-semibold text-terra-600 hover:underline">{c.seeAll}</Link>
    </div>
  );
}

export function ToolsPage({ lang }: { lang: PageLang }) {
  const c = TOOLS_COPY[lang];
  const { products } = useProducts();
  const [kind, setKind] = useState<"dog" | "cat">("dog");
  const [size, setSize] = useState<DogSize>("medium");
  const [age, setAge] = useState("");
  const [kg, setKg] = useState("");
  const [act, setAct] = useState<Activity>("normal");
  const [food, setFood] = useState<FoodType>("dry");
  const ageN = age.trim() === "" ? null : Number(age);
  const kgN = kg.trim() === "" ? null : Number(kg);
  const human = ageN === null ? null : humanAge(kind === "cat" ? "cat" : size, ageN);
  const feed = kgN === null ? null : dailyFeeding(kind, kgN, act, food);
  const pet = kind === "dog" ? "dogs" : "cats";
  const sizeProp = kind === "dog" ? size : undefined;

  const petPick = (
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="block text-sm text-forest-700">{c.pet}
        <select className={input} value={kind} onChange={(e) => setKind(e.target.value as "dog" | "cat")}>
          <option value="dog">{c.dog}</option><option value="cat">{c.cat}</option>
        </select>
      </label>
      {kind === "dog" && (
        <label className="block text-sm text-forest-700">{c.size}
          <select className={input} value={size} onChange={(e) => setSize(e.target.value as DogSize)}>
            {(Object.keys(c.sizes) as DogSize[]).map((s) => <option key={s} value={s}>{c.sizes[s]}</option>)}
          </select>
        </label>
      )}
    </div>
  );

  return (
    <GrowthShell path="/tools" lang={lang} title={c.title} intro={c.intro}>
      <div className="space-y-8">
        <section className={card} aria-labelledby="age-h">
          <h2 id="age-h" className="font-display text-xl font-bold text-forest-800 mb-4">{c.ageTitle}</h2>
          {petPick}
          <label className="block text-sm text-forest-700 mt-3">{c.age}
            <input className={input} inputMode="decimal" type="number" min={0} max={30} step="0.5" value={age} onChange={(e) => setAge(e.target.value)} />
          </label>
          <div role="status" aria-live="polite" className="mt-4 min-h-6">
            {ageN !== null && (human === null ? <p className="text-red-700 text-sm">{c.invalidAge}</p> : <p className="text-lg font-bold text-forest-800">{c.ageResult(human)}</p>)}
          </div>
          <p className="text-xs text-forest-500 mt-1">{c.ageNote}</p>
          {human !== null && <Recs lang={lang} pet={pet} {...(sizeProp ? { size: sizeProp } : {})} products={products} />}
        </section>

        <section className={card} aria-labelledby="feed-h">
          <h2 id="feed-h" className="font-display text-xl font-bold text-forest-800 mb-4">{c.feedTitle}</h2>
          {petPick}
          <div className="grid sm:grid-cols-3 gap-3 mt-3">
            <label className="block text-sm text-forest-700">{c.weight}
              <input className={input} inputMode="decimal" type="number" min={0.5} max={100} step="0.1" value={kg} onChange={(e) => setKg(e.target.value)} />
            </label>
            <label className="block text-sm text-forest-700">{c.activity}
              <select className={input} value={act} onChange={(e) => setAct(e.target.value as Activity)}>
                {(Object.keys(c.acts) as Activity[]).map((a) => <option key={a} value={a}>{c.acts[a]}</option>)}
              </select>
            </label>
            <label className="block text-sm text-forest-700">{c.food}
              <select className={input} value={food} onChange={(e) => setFood(e.target.value as FoodType)}>
                {(Object.keys(c.foods) as FoodType[]).map((f) => <option key={f} value={f}>{c.foods[f]}</option>)}
              </select>
            </label>
          </div>
          <div role="status" aria-live="polite" className="mt-4 min-h-6">
            {kgN !== null && (feed === null ? <p className="text-red-700 text-sm">{c.invalidWeight}</p> : <p className="text-lg font-bold text-forest-800">{c.feedResult(feed.kcalMin, feed.kcalMax, feed.gramsMin, feed.gramsMax, c.foods[food].toLowerCase())}</p>)}
          </div>
          <p className="text-xs text-forest-600 mt-1 rounded-lg bg-cream-100 p-3">{c.note}</p>
          {feed !== null && <Recs lang={lang} pet={pet} {...(sizeProp ? { size: sizeProp } : {})} products={products} foodFirst />}
        </section>
      </div>
    </GrowthShell>
  );
}
