/** כתובת האתר הקנונית. ניתנת להגדרה במשתנה VITE_SITE_URL, ברירת המחדל היא הדומיין הראשי. */
const raw = (typeof import.meta !== "undefined" && (import.meta as { env?: Record<string, string | undefined> }).env?.["VITE_SITE_URL"]) || "";
export const SITE_URL = (/^https?:\/\/[^\s/]+/i.test(raw) ? raw : "https://www.ourpetpath.com").replace(/\/+$/, "");

export const absUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
