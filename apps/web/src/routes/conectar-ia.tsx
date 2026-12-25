import { ConsentPage } from "@features/conectar";
import { searchText } from "@global/guards";
import { createFileRoute } from "@tanstack/react-router";

/** Tela de consentimento do Oráculo. O Worker envia o handle no fragmento `#handle=...`. */
export const Route = createFileRoute("/conectar-ia")({
  validateSearch: (search: Record<string, unknown>): { handle?: string } => ({
    handle: searchText(search.handle),
  }),
  component: function ConectarIa() {
    const search = Route.useSearch();
    const hashHandle =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.hash.replace(/^#/, "")).get("handle") || undefined
        : undefined;
    return <ConsentPage search={{ handle: hashHandle ?? search.handle }} />;
  },
});
