import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/edital")({
  beforeLoad: () => {
    throw redirect({ to: "/materias", replace: true });
  },
});
