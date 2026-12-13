import type { Article } from "@/types";
import { training } from "./training";
import { care } from "./care";
import { breeds } from "./breeds";
import { health } from "./health";
import { nutrition } from "./nutrition";
import { play } from "./play";

/** מאמרי כלבים. כל קובץ מכיל קבוצת נושאים. */
export const dogArticles: Article[] = [...training, ...care, ...breeds, ...health, ...nutrition, ...play];
