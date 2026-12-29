// Content model shared by the public site and the admin panel.
// All rows live in Lovable Cloud (Postgres) and are protected by RLS:
// everyone can read published rows, only admins can write.

export type ContentStatus = "published" | "draft";

export interface ArticleSection {
  heading: string;
  headingHe: string;
  body: string;
  bodyHe: string;
  isCuratorsTouch?: boolean;
}

export interface ArticleRecord {
  id: string;
  legacy_id: string | null;
  title: string;
  title_he: string;
  excerpt: string;
  excerpt_he: string;
  author: string;
  published_date: string;
  read_time: number;
  category: string;
  image: string;
  content: ArticleSection[];
  status: ContentStatus;
  sort_order: number;
  /** "טיפ אישי מהניסיון שלנו" (עמודה personal_tip; חסרה עד שמריצים את המיגרציה). */
  personal_tip?: string | null;
  /** טקסט חלופי לתמונת הכיסוי (עמודה image_alt, מיגרציה 20261222110000). */
  image_alt?: string | null;
  updated_at?: string | null;
  /** סלאג אנגלי לכתובת (עמודה slug, מיגרציה 20261228100000). */
  slug?: string | null;
  meta_description?: string | null;
  tags?: string[] | null;
  related_product_ids?: string[] | null;
}

export interface VideoRecord {
  id: string;
  legacy_id: string | null;
  title: string;
  title_he: string;
  description: string;
  description_he: string;
  thumbnail: string;
  embed_url: string;
  duration: string;
  level: "beginner" | "intermediate" | "advanced";
  category: string;
  lessons: number;
  status: ContentStatus;
  sort_order: number;
  /** העמודות הבאות נוספו במיגרציה 20261220100000 ועשויות להיות חסרות עד שמריצים אותה. */
  slug?: string | null;
  kind?: "course" | "video";
  creator_name?: string | null;
  source_url?: string | null;
  lessons_data?: unknown;
}

export interface QuizOption {
  id: string;
  emoji: string;
  label: string;
  labelHe: string;
}

export interface QuizQuestionRecord {
  id: string;
  quiz_id: string;
  question: string;
  question_he: string;
  field_key: string;
  options: QuizOption[];
  sort_order: number;
}

export interface QuizRecord {
  id: string;
  slug: string | null;
  title: string;
  title_he: string;
  description: string;
  description_he: string;
  status: ContentStatus;
  sort_order: number;
  quiz_questions?: QuizQuestionRecord[];
}

export interface ServiceRecord {
  id: string;
  legacy_id: string | null;
  icon: string;
  title: string;
  title_he: string;
  description: string;
  description_he: string;
  image: string;
  features: string[];
  features_he: string[];
  cta_url: string;
  internal_path: string;
  category: string;
  rating: number;
  status: ContentStatus;
  sort_order: number;
}

const YT_ID = /^[\w-]{6,}$/;

/** מזהה סרטון יוטיוב מכל פורמט נפוץ: watch, youtu.be, embed, shorts, live, v, וגם מזהה חשוף. */
export function youTubeId(input: string): string | null {
  const text = (input || "").trim();
  if (!text) return null;
  if (YT_ID.test(text) && !text.includes(".")) return text;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/")[1] ?? "";
    return YT_ID.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v && YT_ID.test(v)) return v;
    const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{6,})/);
    if (m?.[1]) return m[1];
  }
  return null;
}

/** Turn any YouTube link (watch, share, embed) into an embeddable URL. */
export function toYouTubeEmbed(input: string): string {
  const id = youTubeId(input);
  return id ? `https://www.youtube.com/embed/${id}` : (input || "").trim();
}

export function youTubeThumbnail(input: string): string {
  const id = youTubeId(input);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
}

export function emptyArticle(): Omit<ArticleRecord, "id"> {
  return {
    legacy_id: null,
    title: "",
    title_he: "",
    excerpt: "",
    excerpt_he: "",
    author: "",
    published_date: new Date().toISOString().slice(0, 10),
    read_time: 5,
    category: "dogs",
    image: "",
    content: [{ heading: "", headingHe: "", body: "", bodyHe: "" }],
    slug: "",
    meta_description: "",
    tags: [],
    related_product_ids: [],
    status: "draft",
    sort_order: 0,
  };
}

export function emptyVideo(): Omit<VideoRecord, "id"> {
  return {
    legacy_id: null,
    title: "",
    title_he: "",
    description: "",
    description_he: "",
    thumbnail: "",
    embed_url: "",
    duration: "",
    level: "beginner",
    category: "dogs",
    lessons: 1,
    status: "published",
    sort_order: 0,
  };
}

export function emptyService(): Omit<ServiceRecord, "id"> {
  return {
    legacy_id: null,
    icon: "shield",
    title: "",
    title_he: "",
    description: "",
    description_he: "",
    image: "",
    features: [],
    features_he: [],
    cta_url: "",
    internal_path: "",
    category: "general",
    rating: 5,
    status: "published",
    sort_order: 0,
  };
}
