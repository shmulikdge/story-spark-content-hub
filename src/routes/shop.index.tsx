import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/shop/")({
  beforeLoad: () => {
    throw redirect({ to: "/shop/$category", params: { category: "dogs" } });
  },
});
