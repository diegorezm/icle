import { formatNumber } from "@global/utils/format";
import {
  Art,
  Button,
  Chip,
  FlourishHeading,
  type GameStageId,
  type Hat,
  Mascot,
  type MenuThemeId,
  PixelWorldCanvas,
  Ribbon,
  RpgPointer,
  type Skin,
  StageIcon,
  XpBar,
} from "@icle/ui";
import clsx from "clsx";
import { useState } from "react";
import type { AchievementsScreen } from "../hooks/useAchievements";

type BagPanel = "temas" | "fases" | "axolote" | "conquistas";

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
 * Mochila & Personalização: permite trocar ao vivo os 4 Temas do Menu, as 4 Fases/Terrenos
 * do Modo Jogo, Skins/Chapéus do Axolote e consultar o Mural de Conquistas.
 */
export function AchievementsView({ screen }: { screen: AchievementsScreen }) {
  const { view } = screen;
  const [panel, setPanel] = useState<BagPanel>("temas");
  const [previewStage, setPreviewStage] = useState<GameStageId>(view.stage);
  const [previewSkin, setPreviewSkin] = useState<Skin>(view.skin);
  const [previewTheme, setPreviewTheme] = useState<MenuThemeId>(view.theme);

  const activeStage = view.stages.find((s) => s.id === previewStage) ?? view.stages[0];
  const activeTheme = view.themes.find((t) => t.id === previewTheme) ?? view.themes[0];
  const activeSkin = view.skins.find((s) => s.id === previewSkin) ?? view.skins[0];

  return (
    <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-12">
      {/* Coluna Esquerda: Catálogo categorizado (Temas | Fases | Axolote | Conquistas) */}
      <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
        <div className="flex flex-none flex-wrap items-center justify-between gap-2">
          <FlourishHeading title="Mochila & Personalização" as="h1" />
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Categorias da mochila">
            <Chip pressed={panel === "temas"} onClick={() => setPanel("temas")}>
              Temas ({view.themes.length})
            </Chip>
            <Chip pressed={panel === "fases"} onClick={() => setPanel("fases")}>
              Fases ({view.stages.length})
            </Chip>
            <Chip pressed={panel === "axolote"} onClick={() => setPanel("axolote")}>
              Axolote
            </Chip>
            <Chip pressed={panel === "conquistas"} onClick={() => setPanel("conquistas")}>
              Conquistas · {view.unlocked}/{view.total}
            </Chip>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[12px] border-[2.5px] border-ink bg-paper-raised p-3.5">
          {panel === "temas" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {view.themes.map((th) => {
                const equipped = th.id === view.theme;
                const selected = th.id === previewTheme;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      setPreviewTheme(th.id);
                      screen.chooseTheme(th.id);
                    }}
                    className={clsx(
                      "flex cursor-pointer flex-col gap-2 rounded-[12px] border-[2.5px] p-3.5 text-left transition-transform hover:-translate-y-0.5",
                      equipped
                        ? "border-ink bg-[var(--color-row-active)] text-ink shadow-[0_3px_0_var(--color-ink)]"
                        : selected
                          ? "border-ink bg-card-now text-ink"
                          : "border-ink/45 bg-paper text-ink hover:border-ink",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block size-5 shrink-0 rounded-full border-2 border-ink"
                          style={{ background: `linear-gradient(135deg, ${th.dot[0]} 50%, ${th.dot[1]} 50%)` }}
                        />
                        <b className="text-sm font-extrabold">{th.name}</b>
                      </span>
                      <span className="rounded-sm border border-ink/40 bg-paper-raised px-1.5 py-0.5 text-[10px] font-extrabold text-ink">
                        {equipped ? "Ativo ✓" : th.tag}
                      </span>
                    </div>
                    <p className="text-xs opacity-85">{th.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {panel === "fases" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {view.stages.map((st) => {
                const equipped = st.id === view.stage;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setPreviewStage(st.id);
                      screen.chooseStage(st.id);
                    }}
                    className={clsx(
                      "relative flex cursor-pointer items-center gap-3 rounded-[12px] border-[2.5px] p-3 text-left transition-transform hover:-translate-y-0.5",
                      equipped
                        ? "border-ink bg-[var(--color-row-active)] text-ink shadow-[0_3px_0_var(--color-ink)]"
                        : "border-ink/45 bg-paper text-ink hover:border-ink",
                    )}
                  >
                    <div
                      className="relative flex size-14 shrink-0 items-center justify-center rounded-[10px] border-2 border-ink"
                      style={{ backgroundColor: st.tileBg }}
                    >
                      <StageIcon stageId={st.id} className="size-10" />
                      {equipped && <RpgPointer className="absolute top-1/2 -left-2.5 -translate-y-1/2" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <b className="truncate text-sm font-extrabold">
                          {st.code} · {st.name}
                        </b>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs opacity-85">{st.description}</p>
                      <span className="mt-1 inline-block rounded-sm border border-ink/35 bg-paper-raised px-1.5 py-0.5 text-[10px] font-extrabold text-ink">
                        {equipped ? "Equipada ✓" : st.tag}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {panel === "axolote" && (
            <div className="space-y-4">
              <div>
                <h2 className="mb-2 text-xs font-extrabold tracking-wider text-ink-muted uppercase">
                  Skins do Axolote
                </h2>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {view.skins.map((s) => {
                    const equipped = view.skin === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setPreviewSkin(s.id);
                          if (s.unlocked) screen.choose(s.id);
                        }}
                        className={clsx(
                          "relative flex cursor-pointer flex-col items-center gap-1 rounded-[10px] border-2 p-2.5 text-center transition",
                          equipped
                            ? "border-ink bg-[var(--color-row-active)] text-ink shadow-[0_2px_0_var(--color-ink)]"
                            : s.unlocked
                              ? "border-ink/50 bg-paper hover:border-ink"
                              : "border-dashed border-ink/50 bg-paper-sunken opacity-75",
                        )}
                      >
                        <Mascot skin={s.id} className={clsx("w-14", !s.unlocked && "grayscale")} />
                        <b className="text-xs font-extrabold">{s.name}</b>
                        <span className="text-[10px] font-bold opacity-80">
                          {equipped ? "Equipada ✓" : s.unlocked ? "Liberada" : `Nível ${s.from}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 className="mb-2 text-xs font-extrabold tracking-wider text-ink-muted uppercase">
                  Chapéus por Patente
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  {HATS.map((h) => {
                    const equipped = view.hat === h.id;
                    return (
                      <div
                        key={h.id}
                        className={clsx(
                          "flex flex-col items-center gap-1 rounded-[10px] border-2 p-2.5 text-center",
                          equipped ? "border-ink bg-card-now" : "border-dashed border-ink/45 bg-paper-sunken/70 opacity-80",
                        )}
                      >
                        <Art name={`chapeu.${h.id}`} className="w-14 translate-y-2" />
                        <b className="text-xs font-extrabold">{h.name}</b>
                        <span className="text-[10px] font-bold text-ink-muted">{equipped ? "Ativo ✓" : h.tag}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {panel === "conquistas" && (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(145px,1fr))] gap-2.5">
              {view.achievements.map((a) => (
                <li
                  key={a.id}
                  className={clsx(
                    "rounded-[10px] border-2 border-ink px-2.5 py-2.5 text-center",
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

      {/* Coluna Direita: Ficha do Herói + Prévia Viva da Fase Bayer 4x4 */}
      <div className="flex min-h-0 flex-col gap-3 lg:col-span-5">
        <FlourishHeading title="Prévia do Setup" as="h2" />

        <div className="flex flex-1 flex-col justify-between gap-3 rounded-[12px] border-[2.5px] border-ink bg-paper-raised p-4">
          <div className="relative h-[140px] overflow-hidden rounded-[10px] border-2 border-ink bg-wall">
            <PixelWorldCanvas stageId={previewStage} playing skin={previewSkin} hat={view.hat} />
            <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex items-center justify-between text-xs">
              <span className="rounded-sm bg-[#14100e]/82 px-2 py-0.5 font-extrabold text-[#faf2dc]">
                {activeStage.code} · {activeStage.name}
              </span>
              <span className="rounded-sm bg-[#14100e]/82 px-2 py-0.5 font-bold text-[#faf2dc]">
                {activeTheme.short}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-[10px] border-2 border-ink bg-paper p-3">
            <div className="rounded-t-full rounded-b-[8px] border-2 border-ink bg-teal-strong px-3 pt-2 pb-0.5 shadow-[inset_0_0_0_2px_var(--color-gold)]">
              <Mascot skin={view.skin} hat={view.hat} idle className="w-16" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2">
                <Ribbon tone="maroon" size="sm">
                  {view.rank}
                </Ribbon>
                <span className="text-xs font-extrabold text-ink-muted">Nv. {view.level}</span>
              </div>
              <XpBar value={view.progress} label={`Progresso para o nível ${view.level + 1}`} />
              <div className="flex justify-between text-[11px] font-bold text-ink-muted">
                <span>
                  {formatNumber(view.xp)} / {formatNumber(view.nextLevelAt)} XP
                </span>
                <span>{view.unlocked}/{view.total} conquistas</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t-2 border-dotted border-ink/25 pt-2.5 text-xs">
            <span className="font-bold text-ink-muted">
              Skin: <strong className="text-ink">{activeSkin.name}</strong>
            </span>
            {activeSkin.unlocked && activeSkin.id !== view.skin && (
              <Button onClick={() => screen.choose(activeSkin.id)}>Equipar skin</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
