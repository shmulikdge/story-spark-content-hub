import { createFileRoute, Link } from "@tanstack/react-router";
import { Newspaper, GraduationCap, ListChecks, Handshake } from "lucide-react";
import { useArticles, useVideos, useServices, useQuizzes } from "@/hooks/useContent";
import { AnalyticsWidget } from "@/components/admin/AnalyticsWidget";
import { AdminHeader } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const articles = useArticles();
  const videos = useVideos();
  const services = useServices();
  const quizzes = useQuizzes();

  const cards = [
    {
      to: "/admin/articles",
      label: "מאמרים",
      icon: Newspaper,
      count: articles.data?.length ?? 0,
      color: "bg-forest-600",
    },
    {
      to: "/admin/academy",
      label: "סרטוני אקדמיה",
      icon: GraduationCap,
      count: videos.data?.length ?? 0,
      color: "bg-terra-500",
    },
    {
      to: "/admin/quizzes",
      label: "שאלונים",
      icon: ListChecks,
      count: quizzes.data?.length ?? 0,
      color: "bg-cream-600",
    },
    {
      to: "/admin/services",
      label: "שירותים",
      icon: Handshake,
      count: services.data?.length ?? 0,
      color: "bg-forest-800",
    },
  ];

  return (
    <div className="animate-fade-in">
      <AdminHeader title="סקירה כללית" subtitle="ניהול כל תכני האתר במקום אחד" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="group rounded-2xl bg-white border border-cream-200 p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
          >
            <div
              className={`w-11 h-11 rounded-xl ${c.color} text-cream-50 flex items-center justify-center mb-4`}
            >
              <c.icon className="w-5 h-5" />
            </div>
            <p className="text-3xl font-bold text-forest-800">{c.count}</p>
            <p className="text-sm text-forest-500 mt-1">{c.label}</p>
          </Link>
        ))}
      </div>

      <AnalyticsWidget />

      <div className="mt-8 rounded-2xl bg-white border border-cream-200 p-6">
        <h2 className="font-display text-lg font-semibold text-forest-800">איך זה עובד</h2>
        <ul className="mt-3 space-y-2 text-sm text-forest-600 list-disc ps-5">
          <li>כל שינוי נשמר ישירות במסד הנתונים ומופיע מיד באתר הציבורי.</li>
          <li>רק משתמשים עם הרשאת מנהל יכולים ליצור, לערוך או למחוק תוכן.</li>
          <li>תוכן במצב "טיוטה" אינו מוצג לגולשים.</li>
        </ul>
      </div>
    </div>
  );
}
