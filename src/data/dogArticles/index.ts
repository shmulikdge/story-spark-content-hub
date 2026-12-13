import type { Article } from "@/types";
import { training } from "./training";
import { care } from "./care";
import { breeds } from "./breeds";
import { health } from "./health";
import { nutrition } from "./nutrition";
import { play } from "./play";

const withTopic = (topic: string, list: Article[]): Article[] => list.map((a) => ({ ...a, topic }));

/** מאמרי כלבים. כל קובץ הוא תת-קטגוריה (נושא) באתר. */
export const dogArticles: Article[] = [
  ...withTopic("אילוף והתנהגות", training),
  ...withTopic("גידול וטיפול יומיומי", care),
  ...withTopic("גזעים מיוחדים", breeds),
  ...withTopic("בריאות וחיסונים", health),
  ...withTopic("תזונה והאכלה", nutrition),
  ...withTopic("משחקים והעשרה", play),
];
