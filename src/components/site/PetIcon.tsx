import {
  Dog, Cat, Rabbit, Fish, Bird, PawPrint, BedDouble, House, Bath, Bone, Car, Shirt,
  Droplets, Gem, Crown, Wallet, Utensils, Footprints, Sparkles, type LucideIcon,
} from "lucide-react";

/** מפת אייקוני וקטור אחידים (lucide) במקום אימוג'י, לפי מזהה חיה / קטגוריה / אפשרות בשאלון. */
const ICONS: Record<string, LucideIcon> = {
  // חיות
  dogs: Dog, cats: Cat, rodents: Rabbit, fish: Fish, birds: Bird, all: PawPrint, "": PawPrint,
  Dog: Dog, Cat: Cat, Rodent: Rabbit, Fish: Fish, Bird: Bird,
  // קטגוריות חנות
  beds: BedDouble, homes: House, grooming: Bath, food: Utensils, toys: Bone,
  travel: Car, accessories: Shirt, aquarium: Droplets,
  // שאלון
  walks: Footprints, low: Wallet, mid: Gem, high: Crown,
};

export function iconFor(id: string | undefined): LucideIcon {
  return (id && ICONS[id]) || PawPrint;
}

export function PetIcon({ id, size = 18, className = "" }: { id?: string; size?: number; className?: string }) {
  const Icon = id === "__sparkles" ? Sparkles : iconFor(id);
  return <Icon size={size} strokeWidth={1.5} aria-hidden className={className} />;
}
