import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Newspaper,
  GraduationCap,
  ListChecks,
  Handshake,
  Package,
  Wallet,
  Store,
  LogOut,
  ShieldAlert,
  Loader2,
  ArrowRight,
  Wrench,
  Flag,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { supabase } from "@/lib/supabase";
import { markInternalTraffic } from "@/lib/analytics";
import { useEffect } from "react";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "לוח ניהול — Our Pet Path" },
      { name: "description", content: "ניהול תוכן האתר: מאמרים, אקדמיה, שאלונים ושירותים." },
      { property: "og:title", content: "לוח ניהול — Our Pet Path" },
      { property: "og:description", content: "ניהול תוכן האתר: מאמרים, אקדמיה, שאלונים ושירותים." },
      { name: "robots", content: "noindex, nofollow, noarchive" },
    ],
  }),
  component: AdminLayout,
});

const navItems: { to: string; label: string; icon: typeof Package; exact?: boolean }[] = [
  { to: "/admin", label: "סקירה", icon: LayoutDashboard, exact: true },
  { to: "/admin/articles", label: "מאמרים", icon: Newspaper },
  { to: "/admin/academy", label: "אקדמיה וסרטונים", icon: GraduationCap },
  { to: "/admin/quizzes", label: "שאלונים", icon: ListChecks },
  { to: "/admin/services", label: "שירותים", icon: Handshake },
  { to: "/admin/products", label: "מוצרים", icon: Package },
  { to: "/admin/reports", label: "דיווחי גולשים", icon: Flag },
  { to: "/admin/stores", label: "חנויות וסנכרון", icon: Store },
  { to: "/admin/revenue", label: "הכנסות ותשלומים", icon: Wallet },
  { to: "/admin/tools", label: "כלים וקישורים", icon: Wrench },
];

function AdminLayout() {
  const { session, isAdmin, loading } = useAdminAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => { markInternalTraffic(); }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-forest-500">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <Gate
        title="נדרשת התחברות"
        text="כדי לנהל את תוכן האתר יש להתחבר עם חשבון מנהל."
        actionLabel="למסך ההתחברות"
        onAction={() => void navigate({ to: "/auth", search: { redirect: "/admin" } })}
      />
    );
  }

  if (!isAdmin) {
    return (
      <Gate
        title="אין הרשאת ניהול"
        text="החשבון המחובר אינו מוגדר כמנהל. פנו למנהל המערכת כדי לקבל הרשאה."
        actionLabel="חזרה לאתר"
        onAction={() => void navigate({ to: "/" })}
      />
    );
  }

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", search: { redirect: "/admin" }, replace: true });
  };

  return (
    <div dir="rtl" className="min-h-screen bg-cream-100 flex flex-col lg:flex-row">
      <aside className="lg:w-64 bg-forest-900 text-cream-100 lg:min-h-screen">
        <div className="px-5 py-6 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="font-display text-lg font-semibold text-cream-50">לוח ניהול</p>
            <p className="text-xs text-cream-300 truncate max-w-[11rem]">{session.user.email}</p>
          </div>
          <Link to="/" className="text-cream-300 hover:text-cream-50" aria-label="חזרה לאתר">
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to as string}
                className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                  active ? "bg-cream-50 text-forest-800" : "text-cream-200 hover:bg-white/10"
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 lg:mt-auto">
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-cream-200 transition-colors hover:bg-white/10"
          >
            <LogOut className="w-4 h-4" />
            התנתקות
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 md:p-8 max-w-full overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}

function Gate({
  title,
  text,
  actionLabel,
  onAction,
}: {
  title: string;
  text: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center px-4 bg-cream-50">
      <div className="glass-card max-w-md rounded-3xl p-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-terra-500 text-white flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-forest-800">{title}</h1>
        <p className="text-sm text-forest-500 mt-2">{text}</p>
        <button onClick={onAction} className="btn-primary mt-6">
          {actionLabel}
        </button>
      </div>
    </div>
  );
}
