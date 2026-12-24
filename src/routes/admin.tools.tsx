import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { AdminCard, AdminHeader } from "@/components/admin/ui";
import { GTM_ID } from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";
import { pageTools, siteTools } from "@/lib/webmasterLinks";

export const Route = createFileRoute("/admin/tools")({ component: ToolsPage });

const linkCls = "inline-flex items-center gap-1.5 rounded-lg border border-cream-200 bg-white px-3 py-2 text-sm font-medium text-forest-700 hover:bg-forest-50 hover:border-forest-300 transition-colors";

function ToolsPage() {
  const [path, setPath] = useState("/");
  return (
    <div className="space-y-6">
      <AdminHeader title="כלים וקישורים" subtitle="קיצורי דרך ל-Search Console, Analytics ולכלי בדיקה, עם הכתובות של האתר כבר ממולאות" />

      <AdminCard>
        <div className="p-4 space-y-3">
          <h2 className="font-semibold text-forest-800">בדיקת עמוד ספציפי</h2>
          <p className="text-xs text-forest-400">הדביקו כתובת מלאה או נתיב (למשל <span dir="ltr">/articles/dog-leash-pulling</span>) ובחרו כלי. אחרי פרסום מאמר או מוצר חדש, כדאי לבקש אינדוקס ב"בדיקת כתובת".</p>
          <input dir="ltr" value={path} onChange={(e) => setPath(e.target.value)} className="input-field max-w-xl" aria-label="כתובת או נתיב לבדיקה" placeholder={`${SITE_URL}/articles/...`} />
          <div className="flex flex-wrap gap-2">
            {pageTools(path || "/").map((l) => (
              <a key={l.id} href={l.href} target="_blank" rel="noopener noreferrer" className={linkCls}>{l.label}<ExternalLink size={14} aria-hidden /></a>
            ))}
          </div>
        </div>
      </AdminCard>

      {siteTools(SITE_URL, GTM_ID).map((g) => (
        <AdminCard key={g.group}>
          <div className="p-4 space-y-3">
            <h2 className="font-semibold text-forest-800">{g.group}</h2>
            <div className="flex flex-wrap gap-2">
              {g.links.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={linkCls}>{l.label}<ExternalLink size={14} aria-hidden /></a>
              ))}
            </div>
          </div>
        </AdminCard>
      ))}
      <p className="text-xs text-forest-400">קישורי Search Console מניחים נכס מסוג "קידומת כתובת" של <span dir="ltr">{SITE_URL}/</span>. אם הגדרתם נכס דומיין (domain property), פתחו אותו פעם אחת ידנית והקישורים יעבדו מהחשבון שלכם.</p>
    </div>
  );
}
