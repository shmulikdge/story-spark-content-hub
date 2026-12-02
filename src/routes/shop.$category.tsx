import { createFileRoute, redirect } from "@tanstack/react-router";
import { PETS } from "@/data/taxonomy";

// קישורים ישנים (/shop/dogs וכו') מופנים לעמוד החנות החדש.
export const Route = createFileRoute("/shop/$category")({
  beforeLoad: ({ params }) => {
    const pet = PETS.find((p) => p.id === params.category)?.id;
    throw redirect({ to: "/shop", search: pet ? { pet } : {} });
  },
});
