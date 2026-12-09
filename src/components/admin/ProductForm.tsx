import { useState } from "react";
import { AdminModal, Field } from "@/components/admin/ui";
import { CATEGORIES, COLORS, PETS, type PetId } from "@/data/taxonomy";
import { MATERIALS, SHAPES } from "@/lib/attributes";
import { safeHttpsUrl } from "@/lib/format";
import type { ProductDraft } from "@/types/product";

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
});

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
const numberOrNull = (v: string) => (v === "" ? null : Number(v));

interface Props {
  initial: ProductDraft;
  saving: boolean;
  onSave: (draft: ProductDraft) => void;
  onClose: () => void;
}

/** טופס יחיד גם להוספה ידנית, גם לעריכה, וגם לאישור מוצר שיובא מ-AliExpress. */
export function ProductForm({ initial, saving, onSave, onClose }: Props) {
  const [d, setD] = useState(initial);
  const [error, setError] = useState("");
  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => setD((x) => ({ ...x, [key]: value }));

  const category = CATEGORIES.find((c) => c.id === d.category);
  const subs = category?.subcategories ?? [];

  const submit = () => {
    if (!safeHttpsUrl(d.affiliateLink)) return setError("קישור השותפים חייב להתחיל ב-https://");
    if (d.imageUrl && !safeHttpsUrl(d.imageUrl)) return setError("כתובת התמונה חייבת להתחיל ב-https://");
    if (!d.petTypes.length) return setError("יש לבחור לפחות חיה אחת");
    if (d.price !== null && d.originalPrice !== null && d.originalPrice < d.price) {
      return setError("המחיר המקורי חייב להיות גבוה מהמחיר הנוכחי");
    }
    setError("");
    onSave(d);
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
          <Field label="קישור שותפים">
            <input required dir="ltr" className="input-field" value={d.affiliateLink} onChange={(e) => set("affiliateLink", e.target.value)} placeholder="https://s.click.aliexpress.com/e/..." />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="כתובת תמונה">
            <input dir="ltr" className="input-field" value={d.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://..." />
          </Field>
        </div>
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-error-600">{error}</p>}
    </AdminModal>
  );
}
