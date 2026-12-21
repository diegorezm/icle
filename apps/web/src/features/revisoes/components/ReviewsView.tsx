import { REVIEW_OFFSET_PRESETS } from "@icle/domain";
import { BottomSheet, Button, buttonClass, Chip, Crest, Field, ListRow, Mascot, Notice, Sheet, Tag } from "@icle/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { Reviews } from "../hooks/useReviews";

export function ReviewsView({ reviews }: { reviews: Reviews }) {
  return (
    <Sheet title="Revisões" headingLevel="h1" className="mx-auto flex w-full max-w-3xl flex-col lg:h-full lg:min-h-0">
      <div className="mb-3 flex flex-none gap-1.5" role="group" aria-label="Quais revisões">
        <Chip pressed={reviews.tab === "due"} onClick={() => reviews.setTab("due")}>
          Vencidas · {reviews.dueCount}
        </Chip>
        <Chip pressed={reviews.tab === "upcoming"} onClick={() => reviews.setTab("upcoming")}>
          Próximas · {reviews.upcomingCount}
        </Chip>
      </div>
      {reviews.rows.length ? (
        <div className="stagger min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
          {reviews.rows.map((row) => (
            <ListRow
              key={row.id}
              aside={
                reviews.tab === "due" ? (
                  <Button variant="gold" onClick={() => reviews.review(row.topicId)}>
                    Revisar
                  </Button>
                ) : (
                  <span className="text-xs text-ink-muted">{row.when}</span>
                )
              }
            >
              <span className="flex items-center gap-2.5 py-1">
                <Crest name={row.subject} index={row.subjectIndex} size={26} showInitials={false} />
                <span className="min-w-0">
                  <span className="block">{row.topic}</span>
                  <span className="text-xs text-ink-muted">
                    {row.subject} · {row.stage}ª revisão
                    {reviews.tab === "due" && (
                      <b className={row.late ? "text-rose-strong" : ""}> · {row.when}</b>
                    )}
                  </span>
                  {row.onTimeToday && <Tag className="ml-2" icon="coin">+{reviews.onTimeXp} XP em dia</Tag>}
                </span>
              </span>
            </ListRow>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <Mascot pose="dormindo" className="w-28" />
          <p className="text-ink-muted">
            {reviews.tab === "due"
              ? "Nenhuma revisão vencida. Pergaminhos em dia."
              : reviews.hasExam
                ? reviews.offsets.length
                  ? "As revisões aparecem depois do primeiro estudo de cada assunto."
                  : "As revisões automáticas estão desligadas."
                : "Monte sua campanha para começar."}
          </p>
          {!reviews.hasExam && (
            <Link to="/comecar" className={buttonClass()}>
              Começar
            </Link>
          )}
        </div>
      )}
      <div className="mt-3 flex flex-none flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
        <span className="text-sm text-ink-muted">
          {reviews.offsets.length
            ? `Intervalos depois do primeiro estudo: ${reviews.offsets.map((d) => `${d} ${d === 1 ? "dia" : "dias"}`).join(", ")}`
            : "Revisões automáticas: desligadas"}
        </span>
        <Button variant="quiet" onClick={() => reviews.setEditing(true)}>
          Mudar
        </Button>
      </div>
      <OffsetsSheet reviews={reviews} />
    </Sheet>
  );
}

const sameOffsets = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

function OffsetsSheet({ reviews }: { reviews: Reviews }) {
  const [values, setValues] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const current = values ?? reviews.offsets.map(String);
  const currentNums = current.map((v) => Number(v.trim()));

  const save = () => {
    if (current.length === 0) {
      setError("");
      reviews.saveOffsets([]);
      setValues(null);
      return;
    }
    const parsed = current.map((v) => Number(v.trim()));
    if (parsed.some((n) => !Number.isInteger(n) || n < 1 || n > 365)) {
      setError("Use dias inteiros entre 1 e 365.");
      return;
    }
    setError("");
    reviews.saveOffsets(parsed);
    setValues(null);
  };

  return (
    <BottomSheet
      open={reviews.editing}
      onOpenChange={(open) => {
        reviews.setEditing(open);
        if (!open) {
          setValues(null);
          setError("");
        }
      }}
      title="Intervalos de revisão"
      description="Escolha um ritmo pronto ou personalize os dias depois do primeiro estudo. Vale para os próximos assuntos."
    >
      <div className="flex flex-col gap-3">
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Modelos de intervalos">
          {REVIEW_OFFSET_PRESETS.map((preset) => (
            <Chip
              key={preset.id}
              pressed={sameOffsets(currentNums, preset.offsets)}
              onClick={() => {
                setError("");
                setValues(preset.offsets.map(String));
              }}
            >
              {preset.label}
            </Chip>
          ))}
        </div>
        {current.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {current.map((value, i) => (
              <Field
                key={i}
                label={`${i + 1}ª revisão`}
                type="number"
                min={1}
                max={365}
                value={value}
                onChange={(e) => setValues(current.map((v, j) => (j === i ? e.target.value : v)))}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink-muted">
            Com as revisões desligadas, novos assuntos não agendam revisões automáticas.
          </p>
        )}
        <Button onClick={save}>Salvar</Button>
      </div>
    </BottomSheet>
  );
}
