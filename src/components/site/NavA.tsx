import type { AnchorHTMLAttributes, ReactNode } from "react";
import { hrefFor } from "@/lib/site-nav";

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> {
  page: string;
  onGo: (page: string) => void;
  children?: ReactNode;
}

/** קישור אמיתי (<a href>) שמנווט בצד הלקוח בלחיצה רגילה, וגוגל יכול לעקוב אחריו. */
export function NavA({ page, onGo, children, ...rest }: Props) {
  return (
    <a
      {...rest}
      href={hrefFor(page)}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onGo(page);
      }}
    >
      {children}
    </a>
  );
}
