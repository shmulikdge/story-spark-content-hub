import { useState } from "react";
import { AdminModal, Field } from "@/components/admin/ui";
import { CATEGORIES, COLORS, PETS, type PetId } from "@/data/taxonomy";
import { MATERIALS, SHAPES } from "@/lib/attributes";
import { safeHttpsUrl } from "@/lib/format";
import { useAffiliateSources } from "@/hooks/useAffiliate";
import { detectSourceWith } from "@/lib/affiliate";
import { DEFAULT_SOURCE, SOURCES, isValidSourceSlug, toSourceSlug } from "@/lib/sources";
import type { ProductDraft } from "@/types/product";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { autoTag, mergeAutoTags } from "@/lib/autoTagger";
import { NEEDS, SIZES } from "@/lib/catalog";
import { useStoreRules } from "@/hooks/useStoreRules";
import { applyEnrichment, enrichProduct } from "@/lib/enrichClient";
import { toast } from "sonner";
import { ruleFor } from "@/lib/compliance";
import { useOffers } from "@/hooks/useOffers";
import { isValidAffiliateParam, type Offer, type PriceSource, type StoreAffiliateSettings } from "@/lib/offers";

export const emptyProduct = (): ProductDraft => ({
  aliexpressProductId: null,
  title: "",
  description: "",
  price: null,
  originalPrice: null,
  imageUrl: "",
  affiliateLink: "",
  rating: null,
  category: "beds",
  subcategory: "beds",
  petTypes: ["dogs"],
  colors: [],
  shapes: [],
  materials: [],
  originalTitle: null,
  source: DEFAULT_SOURCE,
  sourceLabel: null,
  bestFor: "",
  petSize: null,
  useCases: [],
  notFor: "",
  tagsManual: false,
  pros: [],
  cons: [],
  summaryHe: "",
  seoTitle: "",
  seoDescription: "",
});

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
const numberOrNull = (v: string) => (v === "" ? null : Number(v));

interface Props {
  initial: ProductDraft;
  saving: boolean;
  onSave: (draft: ProductDraft, offers?: Offer[], stores?: StoreAffiliateSettings[]) => void;
  onClose: () => void;
}

/** טופס יחיד גם להוספה ידנית, גם לעריכה, וגם לאישור מוצר שיובא מ-AliExpress. */
export function ProductForm({ initial, saving, onSave, onClose }: Props) {
  const [d, setD] = useState(initial);
  const rules = useStoreRules();
  const [error, setError] = useState("");
  const [manualSource, setManualSource] = useState(!!initial.id);
  const dbSources = useAffiliateSources().data ?? [];
  const detected = detectSourceWith(d.affiliateLink, dbSources);
  const labelFor = (slug: string, label: string) => (SOURCES.some((s) => s.slug === slug) ? null : label);
  const sourceOptions = [
    ...SOURCES.map((s) => ({ slug: s.slug, label: s.label })),
    ...dbSources.filter((s) => s.is_active && !SOURCES.some((b) => b.slug === s.slug)).map((s) => ({ slug: s.slug, label: s.display_name })),
  ];
  const loaded = useOffers(initial.id);
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const currentOffers = offers ?? loaded.data ?? [];
  const offersReady = !initial.id || loaded.isFetched;
  const patchOffer = (i: number, patch: Partial<Offer>) => setOffers(currentOffers.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => setD((x) => ({ ...x, [key]: value }));

  const category = CATEGORIES.find((c) => c.id === d.category);
  const subs = category?.subcategories ?? [];

  const submit = () => {
    if (!safeHttpsUrl(d.affiliateLink)) return setError("קישור השותפים חייב להתחיל ב-https://");
    if (d.imageUrl && !safeHttpsUrl(d.imageUrl)) return setError("כתובת התמונה חייבת להתחיל ב-https://");
    if (!isValidSourceSlug(d.source)) return setError("יש לבחור מקור, או להזין שם מקור חדש באותיות לטיניות");
    if (!d.petTypes.length) return setError("יש לבחור לפחות חיה אחת");
    if (d.price !== null && d.originalPrice !== null && d.originalPrice < d.price) {
      return setError("המחיר המקורי חייב להיות גבוה מהמחיר הנוכחי");
    }
    for (const o of currentOffers) {
      if (!o.store || !isValidSourceSlug(o.store)) return setError("בכל הצעה יש לבחור חנות");
      if (!safeHttpsUrl(o.affiliateUrl)) return setError("קישור הצעה חייב להתחיל ב-https://");
    }
    if (new Set(currentOffers.map((o) => o.store)).size !== currentOffers.length) return setError("אי אפשר להגדיר שתי הצעות לאותה חנות");
    setError("");
    const stores: StoreAffiliateSettings[] = dbSources
      .filter((s) => s.affiliate_param && s.affiliate_tag && isValidAffiliateParam(s.affiliate_param))
      .map((s) => ({ slug: s.slug, affiliate_param: s.affiliate_param, affiliate_tag: s.affiliate_tag }));
    onSave({ ...d, pros: (d.pros ?? []).filter(Boolean), cons: (d.cons ?? []).filter(Boolean) }, offersReady && (offers !== null || !initial.id) ? currentOffers : undefined, stores);
  };

  return (
    <AdminModal wide title={d.id ? "עריכת מוצר" : "מוצר חדש"} onClose={onClose} onSubmit={submit} saving={saving}>
      {d.imageUrl && safeHttpsUrl(d.imageUrl) && (
        <img src={d.imageUrl} alt="" className="w-24 h-24 rounded-xl object-cover border border-cream-200" />
      )}
      {d.originalTitle && (
        <p dir="ltr" className="text-xs text-forest-400 text-start">
          כותרת מקורית: {d.originalTitle}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <Field label="שם המוצר (בעברית)">
            <input required className="input-field" value={d.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="תיאור קצר">
            <textarea rows={3} className="input-field" value={d.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </div>

        <Field label="קטגוריה">
          <select
            className="input-field"
            value={d.category}
            onChange={(e) => {
              const next = CATEGORIES.find((c) => c.id === e.target.value);
              setD((x) => ({ ...x, category: e.target.value, subcategory: next?.subcategories[0]?.id ?? "" }));
            }}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </Field>
        <Field label="תת-קטגוריה">
          <select required className="input-field" value={d.subcategory} onChange={(e) => set("subcategory", e.target.value)}>
            {subs.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </Field>

        <Field label="מתאים ל...">
          <div className="flex flex-wrap gap-2">
            {PETS.map((p) => (
              <label key={p.id} className="flex items-center gap-1 text-sm">
                <input
                  type="checkbox"
                  checked={d.petTypes.includes(p.id)}
                  onChange={() => set("petTypes", toggle<PetId>(d.petTypes, p.id))}
                />
                {p.emoji} {p.label}
              </label>
            ))}
          </div>
        </Field>
        <Field label="צבעים">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <label key={c.id} className="flex items-center gap-1 text-sm">
                <input type="checkbox" checked={d.colors.includes(c.id)} onChange={() => set("colors", toggle(d.colors, c.id))} />
                {c.label}
              </label>
            ))}
          </div>
        </Field>
        <Field label="צורה" hint="משמש לסינון בחנות">
          <div className="flex flex-wrap gap-2">
            {SHAPES.map((s) => (
              <label key={s.id} className="flex items-center gap-1 text-sm">
                <input type="checkbox" checked={d.shapes.includes(s.id)} onChange={() => set("shapes", toggle(d.shapes, s.id))} />
                {s.label}
              </label>
            ))}
          </div>
        </Field>
        <Field label="חומר" hint="אפשר לבחור כמה חומרים">
          <div className="flex flex-wrap gap-2">
            {MATERIALS.map((m) => (
              <label key={m.id} className="flex items-center gap-1 text-sm">
                <input type="checkbox" checked={d.materials.includes(m.id)} onChange={() => set("materials", toggle(d.materials, m.id))} />
                {m.label}
              </label>
            ))}
          </div>
        </Field>

        <Field label="מחיר (₪)">
          <input type="number" step="0.01" min={0} className="input-field" value={d.price ?? ""} onChange={(e) => set("price", numberOrNull(e.target.value))} />
        </Field>
        <Field label="מחיר מקורי לפני הנחה (₪)" hint="אופציונלי">
          <input type="number" step="0.01" min={0} className="input-field" value={d.originalPrice ?? ""} onChange={(e) => set("originalPrice", numberOrNull(e.target.value))} />
        </Field>
        <Field label="דירוג (0-5)" hint="אופציונלי">
          <input type="number" step="0.1" min={0} max={5} className="input-field" value={d.rating ?? ""} onChange={(e) => set("rating", numberOrNull(e.target.value))} />
        </Field>
        <Field label="מזהה מוצר ב-AliExpress" hint="מונע הוספה כפולה של אותו מוצר">
          <input dir="ltr" className="input-field" value={d.aliexpressProductId ?? ""} onChange={(e) => set("aliexpressProductId", e.target.value.trim() || null)} />
        </Field>
        <div className="md:col-span-2">
          <Field label="קישור שותפים" hint="הקישור נשמר בדיוק כפי שהודבק, כולל כל פרמטרי המעקב. המקור מזוהה אוטומטית מהקישור">
            <input
              required
              dir="ltr"
              className="input-field"
              value={d.affiliateLink}
              onChange={(e) => {
                const link = e.target.value;
                const detected = detectSourceWith(link, dbSources);
                setD((prev) => ({ ...prev, affiliateLink: link, ...(detected && !manualSource ? { source: detected.slug, sourceLabel: labelFor(detected.slug, detected.label) } : {}) }));
              }}
              placeholder="https://s.click.aliexpress.com/e/... או https://onelink.shein.com/..."
            />
          </Field>
        </div>
        <Field label="חנות / מקור" hint={detected ? `זוהה אוטומטית: ${detected.label}` : "לא זוהה מהקישור. בחרו ידנית או הוסיפו מקור חדש"}>
          <select
            className="input-field"
            value={sourceOptions.some((s) => s.slug === d.source) ? d.source : "__custom"}
            onChange={(e) => {
              setManualSource(true);
              if (e.target.value === "__custom") setD((prev) => ({ ...prev, source: "", sourceLabel: "" }));
              else setD((prev) => ({ ...prev, source: e.target.value, sourceLabel: labelFor(e.target.value, sourceOptions.find((o) => o.slug === e.target.value)?.label ?? "") }));
            }}
          >
            {sourceOptions.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
            <option value="__custom">מקור חדש...</option>
          </select>
        </Field>
        {!sourceOptions.some((s) => s.slug === d.source) && (
          <Field label="שם המקור החדש" hint="לדוגמה: Temu. נוצר מזהה אוטומטי באותיות לטיניות">
            <input
              className="input-field"
              value={d.sourceLabel ?? ""}
              onChange={(e) => setD((prev) => ({ ...prev, sourceLabel: e.target.value, source: toSourceSlug(e.target.value) }))}
              placeholder="Temu"
            />
          </Field>
        )}
        <div className="md:col-span-2">
          <Field label="כתובת תמונה">
            <ImageUploader folder="products" value={d.imageUrl} onChange={(u) => set("imageUrl", u)} />
            {ruleFor(rules.data, d.source).image_policy !== "mirror_allowed" && (
              <p className="text-xs text-warning-700 mt-1">מדיניות התמונות של החנות: {ruleFor(rules.data, d.source).image_policy === "api_only" ? "רק תמונות מה-API שלה" : "הטמעה מקישור בלבד"}. העלאת עותק משלכם עלולה לחרוג מתנאי התוכנית.</p>
            )}
          </Field>
        </div>

        <div className="md:col-span-2 border-t border-cream-200 pt-4 space-y-3">
          <h3 className="font-semibold text-forest-800">תוכן עריכה (מוצג בעמוד המוצר)</h3>
          <Field label="למי זה מתאים (best_for)">
            <input className="input-field" value={d.bestFor ?? ""} maxLength={160} onChange={(e) => set("bestFor", e.target.value)} placeholder="לכלבים קטנים שאוהבים ללעוס" />
          </Field>
          <Field label="למי זה פחות מתאים (not_for)">
            <input className="input-field" value={d.notFor ?? ""} maxLength={160} onChange={(e) => set("notFor", e.target.value)} placeholder="פחות מתאים לכלבים גדולים" />
          </Field>
          <div className="rounded-xl border border-cream-200 p-3 space-y-3" data-testid="tag-editor">
            <div className="flex flex-wrap items-center gap-3">
              <h4 className="font-medium text-forest-800 me-auto">תיוג לסינון בחנות</h4>
              <button type="button" className="btn-outline text-sm" onClick={async () => {
                try { const e = await enrichProduct({ title: d.originalTitle || d.title, description: d.description, store: d.source }); setD((o) => applyEnrichment(o, e, o.originalTitle || o.title)); toast.success("הועשר ב-AI. בדקו ושמרו"); }
                catch (err) { toast.error(err instanceof Error && err.message ? err.message : "העשרה לא זמינה", { duration: 10000 }); }
              }}>העשר ב-AI</button>
              <button type="button" className="btn-outline text-sm" onClick={() => setD((o) => mergeAutoTags({ ...o, tagsManual: false }, autoTag(o.title, o.originalTitle, o.summaryHe)))}>תייג אוטומטית</button>
              <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={!!d.tagsManual} onChange={(e) => set("tagsManual", e.target.checked)} /> תוייג ידנית (ייבוא לא ידרוס)</label>
            </div>
            <Field label="גודל חיה">
              <select className="input-field" value={d.petSize ?? ""} onChange={(e) => set("petSize", (e.target.value || null) as ProductDraft["petSize"])}>
                <option value="">לא מוגדר</option>
                {SIZES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                <option value="all">כל הגדלים</option>
              </select>
            </Field>
            <Field label="צורך / בעיה">
              <div className="flex flex-wrap gap-2">
                {NEEDS.map((n) => (
                  <label key={n.id} className="flex items-center gap-1 text-sm">
                    <input type="checkbox" checked={(d.useCases ?? []).includes(n.id)} onChange={() => set("useCases", toggle(d.useCases ?? [], n.id))} />
                    {n.label}
                  </label>
                ))}
              </div>
            </Field>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="יתרונות" hint="שורה לכל יתרון">
              <textarea rows={4} className="input-field" value={(d.pros ?? []).join("\n")} onChange={(e) => set("pros", e.target.value.split("\n"))} />
            </Field>
            <Field label="חסרונות" hint="שורה לכל חיסרון">
              <textarea rows={4} className="input-field" value={(d.cons ?? []).join("\n")} onChange={(e) => set("cons", e.target.value.split("\n"))} />
            </Field>
          </div>
          <Field label="סיכום קצר מקורי בעברית" hint="2-3 משפטים: מה זה, למה לבחור, על מה להתפשר. בלי ביקורת אישית מומצאת">
            <textarea rows={3} className="input-field" value={d.summaryHe ?? ""} onChange={(e) => set("summaryHe", e.target.value)} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="כותרת SEO" hint="עד 60 תווים">
              <input className="input-field" maxLength={70} value={d.seoTitle ?? ""} onChange={(e) => set("seoTitle", e.target.value)} />
            </Field>
            <Field label="תיאור SEO" hint="עד 158 תווים">
              <input className="input-field" maxLength={170} value={d.seoDescription ?? ""} onChange={(e) => set("seoDescription", e.target.value)} />
            </Field>
          </div>
        </div>

        <div className="md:col-span-2 border-t border-cream-200 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-forest-800">הצעות לפי חנות</h3>
            <button
              type="button"
              className="text-sm font-semibold text-forest-700 underline"
              onClick={() => setOffers([...currentOffers, { store: sourceOptions.find((s) => !currentOffers.some((o) => o.store === s.slug))?.slug ?? "", externalProductId: null, affiliateUrl: "", price: null, currency: "ILS", originalPrice: null, inStock: true, priceSource: "check_on_store", lastSyncedAt: null }])}
            >
              + הוספת חנות
            </button>
          </div>
          <p className="text-xs text-forest-500">מוצר אחד, כמה חנויות. בעמוד המוצר תוצג טבלת השוואה. מחיר "בדוק בחנות" לא יוצג באתר. פרמטר שותפים של החנות (אם הוגדר) יתווסף לקישור רק אם הוא חסר.</p>
          {initial.id && !loaded.isFetched && <p className="text-sm text-forest-500">טוען הצעות...</p>}
          {currentOffers.length === 0 && offersReady && <p className="text-sm text-forest-500">אין הצעות נוספות. בעמוד המוצר תוצג הצעה אחת מקישור השותפים הראשי.</p>}
          {currentOffers.map((o, i) => (
            <div key={i} className="grid gap-2 md:grid-cols-6 items-end rounded-xl border border-cream-200 p-3">
              <Field label="חנות">
                <select className="input-field" value={o.store} onChange={(e) => patchOffer(i, { store: e.target.value })}>
                  <option value="">בחרו...</option>
                  {sourceOptions.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
                </select>
              </Field>
              <div className="md:col-span-3">
                <Field label="קישור שותפים">
                  <input dir="ltr" className="input-field" value={o.affiliateUrl} onChange={(e) => patchOffer(i, { affiliateUrl: e.target.value })} placeholder="https://..." />
                </Field>
              </div>
              <Field label="מקור מחיר">
                <select className="input-field" value={o.priceSource} onChange={(e) => patchOffer(i, { priceSource: e.target.value as PriceSource })}>
                  <option value="check_on_store">בדוק בחנות (בלי מחיר)</option>
                  <option value="manual">ידני</option>
                  <option value="api_sync">סנכרון API</option>
                </select>
              </Field>
              <Field label="מחיר (₪)">
                <input type="number" step="0.01" min={0} disabled={o.priceSource === "check_on_store"} className="input-field" value={o.price ?? ""} onChange={(e) => patchOffer(i, { price: numberOrNull(e.target.value) })} />
              </Field>
              <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={o.inStock} onChange={(e) => patchOffer(i, { inStock: e.target.checked })} /> במלאי</label>
              <button type="button" className="text-sm text-error-600 underline justify-self-start" onClick={() => setOffers(currentOffers.filter((_, j) => j !== i))}>הסרה</button>
            </div>
          ))}
        </div>
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-error-600">{error}</p>}
    </AdminModal>
  );
}
