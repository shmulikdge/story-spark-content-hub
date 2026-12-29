import { DISCLOSURE_TEXT } from "@/lib/compliance";

export function AffiliateDisclosure({ className = "" }: { className?: string }) {
  return <p className={`text-xs text-forest-500 ${className}`} data-testid="affiliate-disclosure">{DISCLOSURE_TEXT}</p>;
}
