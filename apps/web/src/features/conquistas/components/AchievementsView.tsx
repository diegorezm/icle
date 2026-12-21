import type { BattleSceneId } from "@global/game/battleScene";
import { formatNumber } from "@global/utils/format";
import { Art, Button, Chip, type Hat, Icon, type IconName, Mascot, Ribbon, Sheet, type Skin, XpBar } from "@icle/ui";
import clsx from "clsx";
import { useState } from "react";
import type { AchievementsScreen } from "../hooks/useAchievements";

type BagSlot =
  | {
      id: string;
      kind: "skin";
      skin: Skin;
      name: string;
      tag: string;
      description: string;
      unlocked: boolean;
      equipped: boolean;
    }
  | {
      id: string;
      kind: "hat";
      hat: Hat;
      name: string;
      tag: string;
      description: string;
      unlocked: boolean;
      equipped: boolean;
    }
  | {
      id: string;
      kind: "scene";
      sceneId: BattleSceneId | "chuva" | "oraculo";
      icon: IconName;
      name: string;
      tag: string;
      description: string;
      unlocked: boolean;
      equipped: boolean;
    };

const HATS: { id: Hat; name: string; tag: string; description: string }[] = [
  {
    id: "capelo",
    name: "Capelo clássico",
    tag: "Patente inicial",
    description: "Chapéu de entrada na guilda. Acompanha os primeiros níveis da jornada.",
  },
  {
    id: "mago",
    name: "Chapéu de mago",
    tag: "Patente avançada",
    description: "Acompanha automaticamente o aventureiro ao subir de patente com estudo real.",
  },
  {
    id: "coroa",
    name: "Coroa da lenda",
    tag: "Patente máxima",
    description: "Símbolo de constância nas patentes mais altas. Nunca é comprada — só conquistada.",
  },
];

/**
 * Mochila estilo Códice (cabe inteira em uma tela no desktop): ficha do Axolote fixa à esquerda
 * e painel à direita alternando entre Equipamentos (grid DQ8) e Mural de Conquistas com scroll próprio.
 */
export function AchievementsView({ screen }: { screen: AchievementsScreen }) {
  const { view } = screen;
  const [selectedId, setSelectedId] = useState<string>(`skin-${view.skin}`);
  const [panel, setPanel] = useState<"equipamentos" | "conquistas">("equipamentos");

  const slots: BagSlot[] = [
    ...view.skins.map((s) => ({
      id: `skin-${s.id}`,
      kind: "skin" as const,
      skin: s.id,
      name: `Axolote ${s.name}`,
      tag: s.unlocked ? "Aparência" : `Nível ${s.from}`,
      description: s.unlocked
        ? `Aparência ${s.name.toLowerCase()} liberada. Troque quando quiser sem alterar seu progresso.`
        : `Libera automaticamente ao alcançar o nível ${s.from} estudando.`,
      unlocked: s.unlocked,
      equipped: view.skin === s.id,
    })),
    ...HATS.map((h) => ({
      id: `hat-${h.id}`,
      kind: "hat" as const,
      hat: h.id,
      name: h.name,
      tag: h.tag,
      description: h.description,
      unlocked: view.hat === h.id,
      equipped: view.hat === h.id,
    })),
    ...view.scenes.map((sc) => ({
      id: `scene-${sc.id}`,
      kind: "scene" as const,
      sceneId: sc.id,
      icon: sc.icon,
      name: sc.name,
      tag: sc.tag,
      description: sc.description,
      unlocked: sc.available,
      equipped: sc.available && view.scene === sc.id,
    })),
  ];

  const selected = slots.find((s) => s.id === selectedId) ?? slots[0];

  const equipSelected = () => {
    if (!selected.unlocked || selected.equipped) return;
    if (selected.kind === "skin") screen.choose(selected.skin);
    if (selected.kind === "scene" && (selected.sceneId === "estrada" || selected.sceneId === "taverna")) {
      screen.chooseScene(selected.sceneId);
    }
  };

  return (
    <Sheet
      title="Mochila do Aventureiro"
      headingLevel="h1"
      className="flex flex-col lg:h-full lg:min-h-0"
    >
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Ficha viva do Axolote */}
        <div className="flex flex-col items-center justify-between gap-3 rounded-control border-2 border-ink bg-paper-raised p-4 text-center">
          <div className="flex flex-col items-center">
            <div className="rounded-t-full rounded-b-[8px] border-2 border-ink bg-teal-strong px-5 pt-3 pb-1 shadow-[inset_0_0_0_3px_var(--color-gold)]">
              <Mascot skin={view.skin} hat={view.hat} idle className="w-28" />
            </div>
            <div className="relative -mt-3">
              <Ribbon tone="maroon" size="sm">
                {view.rank}
              </Ribbon>
            </div>
            <p className="mt-1 text-xs font-extrabold text-ink-muted">Nível {view.level}</p>
          </div>

          <div className="w-full space-y-1">
            <XpBar value={view.progress} label={`Progresso para o nível ${view.level + 1}`} />
            <div className="flex justify-between text-[11px] font-bold text-ink-muted">
              <span>
                {formatNumber(view.xp)} / {formatNumber(view.nextLevelAt)} XP
              </span>
              <span>Nv. {view.level + 1}</span>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 text-xs">
            <div className="rounded-control border-2 border-ink bg-paper p-2">
              <span className="block text-[10px] font-extrabold uppercase text-ink-muted">Conquistas</span>
              <b className="text-sm font-extrabold text-ink">
                {view.unlocked} / {view.total}
              </b>
            </div>
            <div className="rounded-control border-2 border-ink bg-paper p-2">
              <span className="block text-[10px] font-extrabold uppercase text-ink-muted">Cenário</span>
              <b className="block truncate text-xs font-extrabold text-ink">
                {view.scene === "taverna" ? "Lareira" : "Estrada"}
              </b>
            </div>
          </div>
        </div>

        {/* Painel direito: Equipamentos (grid DQ8) ou Conquistas, com scroll interno próprio */}
        <div className="flex min-h-0 flex-col gap-3 rounded-control border-2 border-ink bg-paper-raised p-3.5">
          <div className="flex flex-none flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-dashed border-rule pb-2.5">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Seções da mochila">
              <Chip pressed={panel === "equipamentos"} onClick={() => setPanel("equipamentos")}>
                Equipamentos
              </Chip>
              <Chip pressed={panel === "conquistas"} onClick={() => setPanel("conquistas")}>
                Conquistas · {view.unlocked}/{view.total}
              </Chip>
            </div>
            {panel === "equipamentos" && (
              <span className="text-xs font-extrabold text-maroon">E = Equipado</span>
            )}
          </div>

          {panel === "equipamentos" ? (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="listbox" aria-label="Itens da mochila">
                  {slots.map((slot) => {
                    const isSel = slot.id === selected.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        role="option"
                        aria-selected={isSel}
                        aria-label={`${slot.name}${slot.equipped ? " (equipado)" : !slot.unlocked ? ` (${slot.tag})` : ""}`}
                        onClick={() => setSelectedId(slot.id)}
                        className={clsx(
                          "relative grid h-[74px] place-items-center rounded-control border-2 p-1.5 transition",
                          isSel
                            ? "border-ink bg-card-now shadow-[inset_0_0_0_2px_var(--color-gold),0_2px_0_var(--color-ink)]"
                            : slot.unlocked
                              ? "border-ink bg-paper-sunken hover:bg-paper"
                              : "border-dashed border-ink/60 bg-paper-sunken/70 opacity-75 hover:opacity-100",
                        )}
                      >
                        {slot.kind === "skin" && (
                          <Mascot
                            skin={slot.skin}
                            className={clsx("w-12", !slot.unlocked && "opacity-60 grayscale")}
                          />
                        )}
                        {slot.kind === "hat" && (
                          <Art
                            name={`chapeu.${slot.hat}`}
                            className={clsx("w-14 translate-y-3", !slot.unlocked && "opacity-60 grayscale")}
                          />
                        )}
                        {slot.kind === "scene" && <Icon name={slot.icon} className="size-6 text-ink" />}

                        {slot.equipped && (
                          <span className="absolute right-1 bottom-1 rounded-sm bg-maroon px-1 text-[10px] leading-tight font-extrabold text-paper-raised">
                            E
                          </span>
                        )}
                        {!slot.unlocked && (
                          <span className="absolute top-1 left-1 rounded-sm bg-paper-raised px-1 text-[9px] leading-tight font-extrabold text-ink-muted">
                            {slot.tag}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rodapé de detalhe do item selecionado */}
              <div className="flex flex-none flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-dashed border-rule pt-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-sm font-extrabold text-ink">{selected.name}</b>
                    <span className="rounded-sm border border-ink/35 bg-paper-sunken px-1.5 py-0.5 text-[11px] font-bold text-ink-muted">
                      {selected.tag}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">{selected.description}</p>
                </div>

                {selected.kind !== "hat" && (
                  <Button
                    variant={selected.equipped || !selected.unlocked ? "quiet" : "primary"}
                    disabled={selected.equipped || !selected.unlocked}
                    onClick={equipSelected}
                  >
                    {selected.equipped ? "Equipado" : selected.unlocked ? "Equipar" : selected.tag}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <ul className="grid min-h-0 flex-1 grid-cols-[repeat(auto-fill,minmax(138px,1fr))] content-start gap-2.5 overflow-y-auto overscroll-contain pr-1">
              {view.achievements.map((a) => (
                <li
                  key={a.id}
                  className={clsx(
                    "rounded border-2 border-ink px-2 py-2 text-center",
                    a.unlocked ? "bg-paper" : "border-dashed bg-paper-sunken text-ink-muted",
                  )}
                  title={a.description}
                >
                  <span
                    className={clsx(
                      "font-title mx-auto mb-1 grid size-10 place-items-center rounded-full border-2 border-ink text-[22px]",
                      a.unlocked ? "bg-gold text-ink" : "bg-paper-sunken",
                    )}
                    aria-hidden
                  >
                    {a.initial}
                  </span>
                  <b className="block text-xs font-extrabold">{a.title}</b>
                  <span className="block text-[11px]">{a.description}</span>
                  <span className="mt-1 block text-[11px] font-bold">{a.progressText}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Sheet>
  );
}
