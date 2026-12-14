import { createFileRoute, redirect } from "@tanstack/react-router";

/* The Cost module is the whole product for now (PRD 1.3), so home opens it. */
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/cost", search: { tab: "categories" } });
  },
});
