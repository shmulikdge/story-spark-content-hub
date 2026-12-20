import { useEffect, useRef, useState } from "react";

/** שדה חיפוש עם השהיה: מחזיר ערך מקומי מיידי, וקורא ל-onCommit רק אחרי שהמשתמש הפסיק להקליד. מסתנכרן כשהערך החיצוני משתנה (למשל איפוס). */
export function useDebouncedField(external: string, onCommit: (value: string) => void, delay = 300) {
  const [value, setValue] = useState(external);
  const last = useRef(external);
  const commit = useRef(onCommit);
  commit.current = onCommit;

  useEffect(() => {
    if (external !== last.current) {
      last.current = external;
      setValue(external);
    }
  }, [external]);

  useEffect(() => {
    if (value === last.current) return;
    const t = setTimeout(() => {
      last.current = value;
      commit.current(value);
    }, delay);
    return () => clearTimeout(t);
  }, [value, delay]);

  return [value, setValue] as const;
}
