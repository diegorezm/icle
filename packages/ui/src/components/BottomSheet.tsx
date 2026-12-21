import * as Dialog from "@radix-ui/react-dialog";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { Ribbon } from "./Ribbon";

/**
 * Folha que sobe da base no celular e vira diálogo centrado (ou gaveta lateral
 * direita quando `side` é verdadeiro) no desktop. Comportamento acessível pelo Radix.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  dismissible = true,
  wide = false,
  side = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Falso para uma decisão obrigatória: sem botão de fechar, Esc nem clique fora. */
  dismissible?: boolean;
  /** Diálogo largo no desktop (ex.: agenda semanal completa). */
  wide?: boolean;
  /** Gaveta lateral direita em altura total no desktop (dossiê / detalhes ricos). */
  side?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40 data-[state=open]:animate-[fade-in_180ms_ease-out] data-[state=closed]:animate-[fade-out_160ms_ease-in]" />
        <Dialog.Content
          onEscapeKeyDown={dismissible ? undefined : (e) => e.preventDefault()}
          onPointerDownOutside={dismissible ? undefined : (e) => e.preventDefault()}
          className={clsx(
            "fixed z-50 flex flex-col border-2 border-ink bg-paper shadow-[var(--shadow-inset-rule),var(--shadow-sheet)]",
            "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-[10px] pt-9",
            "data-[state=open]:animate-[sheet-up_240ms_var(--ease-out-soft)] data-[state=closed]:animate-[sheet-down_180ms_ease-in]",
            side
              ? [
                  "md:inset-y-0 md:right-0 md:left-auto md:top-0 md:h-dvh md:max-h-dvh md:w-[min(35rem,calc(100vw-2rem))] md:overflow-hidden md:rounded-none md:rounded-l-[10px] md:border-y-0 md:border-r-0 md:pt-0",
                  "md:data-[state=open]:animate-[sheet-right-in_240ms_var(--ease-out-soft)] md:data-[state=closed]:animate-[sheet-right-out_180ms_ease-in]",
                ]
              : [
                  "md:data-[state=open]:animate-[dialog-in_200ms_var(--ease-out-soft)] md:data-[state=closed]:animate-[dialog-out_150ms_ease-in]",
                  wide
                    ? "md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[85dvh] md:w-[min(64rem,calc(100vw-2rem))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded"
                    : "md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[85dvh] md:w-[min(32rem,calc(100vw-2rem))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded",
                ],
          )}
        >
          {side ? (
            <>
              {/* Mobile: faixa pendurada no topo */}
              <div className="md:hidden">
                <Dialog.Title className="absolute -top-4 left-1/2 max-w-[calc(100%-3rem)] -translate-x-1/2 whitespace-nowrap">
                  <Ribbon>{title}</Ribbon>
                </Dialog.Title>
                {dismissible && (
                  <Dialog.Close
                    className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded text-ink-muted hover:text-ink"
                    aria-label="Fechar"
                  >
                    <Icon name="close" />
                  </Dialog.Close>
                )}
              </div>

              {/* Desktop: viga superior de madeira com título e botão fechar dedicados */}
              <div className="hidden flex-none items-center justify-between gap-3 border-b-[3px] border-wood-dark bg-wood px-4 py-2.5 text-paper-raised md:flex">
                <Dialog.Title className="font-title min-w-0 truncate text-[26px] leading-none">
                  {title}
                </Dialog.Title>
                {dismissible && (
                  <Dialog.Close
                    className="grid size-9 flex-none place-items-center rounded-control border-2 border-ink bg-paper-raised text-ink shadow-[0_2px_0_var(--color-wood-dark)] transition hover:bg-card-now"
                    aria-label="Fechar"
                  >
                    <Icon name="close" className="size-4" />
                  </Dialog.Close>
                )}
              </div>
            </>
          ) : (
            <>
              <Dialog.Title className="absolute -top-4 left-1/2 max-w-[calc(100%-3rem)] -translate-x-1/2 whitespace-nowrap">
                <Ribbon>{title}</Ribbon>
              </Dialog.Title>
              {dismissible && (
                <Dialog.Close
                  className="absolute top-2 right-2 grid size-11 place-items-center rounded text-ink-muted hover:text-ink"
                  aria-label="Fechar"
                >
                  <Icon name="close" />
                </Dialog.Close>
              )}
            </>
          )}

          {/* A rolagem fica por dentro, para a faixa ou viga do topo nunca serem cortadas. */}
          <div
            className={clsx(
              "min-h-0 flex-1 overflow-y-auto overscroll-contain",
              side
                ? "px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-5"
                : "px-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
            )}
          >
            {description ? (
              <Dialog.Description className="mb-3 text-sm text-ink-muted">{description}</Dialog.Description>
            ) : (
              <Dialog.Description className="sr-only">{title}</Dialog.Description>
            )}
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
