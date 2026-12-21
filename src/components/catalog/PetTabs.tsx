import { Link } from "@tanstack/react-router";
import { PETS, type PetId } from "@/data/taxonomy";
import { PetIcon } from "@/components/site/PetIcon";
import { forPet } from "@/lib/catalog";
import type { Product } from "@/types/product";

const tab = (active: boolean) =>
  `shrink-0 flex flex-col items-center gap-1 min-w-20 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-2 active:scale-[0.98] ${
    active
      ? "border-forest-600 bg-forest-600 text-cream-50"
      : "border-cream-300 bg-white text-forest-700 hover:border-forest-400"
  }`;

export function PetTabs({ products, active }: { products: Product[]; active?: PetId }) {
  return (
    <nav aria-label="בחירת חיה" className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
      <Link to="/shop" search={{}} className={tab(!active)}>
        <PetIcon id="all" size={24} />
        הכול
      </Link>
      {PETS.map((pet) => {
        const empty = products.length > 0 && forPet(products, pet.id).length === 0;
        return (
          <Link key={pet.id} to="/shop" search={{ pet: pet.id }} className={tab(active === pet.id)}>
            <PetIcon id={pet.id} size={24} />
            <span>{pet.label}</span>
            {empty && <span className="text-[10px] font-normal opacity-70">בקרוב</span>}
          </Link>
        );
      })}
    </nav>
  );
}
