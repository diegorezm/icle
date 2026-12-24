import {
  BottomSheet,
  Button,
  buttonClass,
  CodexCursor,
  Crest,
  Field,
  FlourishHeading,
  IconButton,
  Mascot,
  Sheet,
} from "@icle/ui";
import { useLayout } from "@global/hooks/useLayout";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import type { Syllabus } from "../hooks/useSyllabus";
import { ExamForm } from "./ExamForm";
import { SubjectPanel } from "./SubjectPanel";

/**
 * Matérias. Desktop: resumo da campanha no topo, lista de matérias à esquerda
 * e a matéria escolhida à direita. Celular: a matéria abre numa folha da base.
 */
export function SyllabusView({ syllabus }: { syllabus: Syllabus }) {
  const { mobile } = useLayout();
  const { view } = syllabus;
  const [newSubject, setNewSubject] = useState("");
  const [open, setOpen] = useState(false);
  const [reordering, setReordering] = useState(false);

  if (!view)
    return (
      <Sheet title="Matérias" headingLevel="h1" className="mx-auto max-w-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <Mascot pose="dormindo" className="w-36" />
          <p>Nenhuma campanha ainda.</p>
          <Link to="/comecar" className={buttonClass()}>
            Começar
          </Link>
        </div>
      </Sheet>
    );

  const list = (
    <div className="flex min-h-0 flex-1 flex-col gap-1">
      {view.subjects.length > 1 && (
        <div className="mb-1 flex flex-none justify-end">
          <button
            type="button"
            onClick={() => setReordering((v) => !v)}
            className="min-h-9 px-2 text-xs font-extrabold text-ink-muted underline hover:text-ink"
          >
            {reordering ? "Concluir ordem" : "Reordenar"}
          </button>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain pr-1">
      {view.subjects.map((subject) => {
        const active = view.current?.id === subject.id && !mobile;
        return (
          <div
            key={subject.id}
            className={clsx(
              "group flex min-w-0 items-center rounded-control border-2 transition-colors",
              active
                ? "border-ink bg-card-now shadow-[inset_0_0_0_2px_var(--color-gold),0_2px_0_var(--color-ink)]"
                : "border-transparent hover:border-rule hover:bg-paper-raised/70",
            )}
          >
            <button
              type="button"
              onClick={() => {
                syllabus.select(subject.id);
                setOpen(true);
              }}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left"
            >
              <Crest name={subject.name} index={subject.index} size={36} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span
                    className={clsx("truncate leading-snug", active ? "font-extrabold text-ink" : "font-bold text-ink")}
                    title={subject.name}
                  >
                    {subject.name}
                  </span>
                  <span className="shrink-0 text-[11px] font-bold text-ink-muted">peso {subject.weight}</span>
                </span>
                <span className="mt-1 grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1 text-[11px] font-extrabold">
                  <span className="text-green-strong">COB {subject.coverage}%</span>
                  <span className="h-2 overflow-hidden rounded-sm border border-ink bg-paper-sunken">
                    <span className="block h-full bg-green-strong" style={{ width: `${subject.coverage}%` }} />
                  </span>
                  {subject.accuracy !== null && (
                    <>
                      <span className={subject.accuracy < 70 ? "text-rose-strong" : "text-teal-strong"}>
                        APR {subject.accuracy}%
                      </span>
                      <span className="h-2 overflow-hidden rounded-sm border border-ink bg-paper-sunken">
                        <span
                          className={clsx("block h-full", subject.accuracy < 70 ? "bg-rose-strong" : "bg-teal-strong")}
                          style={{ width: `${subject.accuracy}%` }}
                        />
                      </span>
                    </>
                  )}
                </span>
              </span>
              {active && !reordering && <CodexCursor className="ml-1" />}
            </button>
            {reordering && (
              <span className="flex flex-none items-center pr-0.5">
                <IconButton
                  icon="caret"
                  className="rotate-180"
                  label={`Subir ${subject.name}`}
                  disabled={subject.index === 0}
                  onClick={() => syllabus.moveSubject(subject.id, -1)}
                />
                <IconButton
                  icon="caret"
                  label={`Descer ${subject.name}`}
                  disabled={subject.index === view.subjects.length - 1}
                  onClick={() => syllabus.moveSubject(subject.id, 1)}
                />
              </span>
            )}
          </div>
        );
      })}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          syllabus.addSubject(newSubject);
          setNewSubject("");
        }}
        className="mt-2 flex flex-none items-end gap-2 border-t-[1.5px] border-dashed border-rule pt-2.5"
      >
        <Field className="flex-1" label="Nova matéria" value={newSubject} onChange={(e) => setNewSubject(e.target.value)} />
        <Button type="submit" variant="quiet">
          Pôr
        </Button>
      </form>
    </div>
  );

  const confirm = (
    <BottomSheet
      open={Boolean(syllabus.pending)}
      onOpenChange={(o) => !o && syllabus.cancelDelete()}
      title="Excluir?"
      description={
        syllabus.pending
          ? `${syllabus.pending.name}${syllabus.pending.sessions ? ` e ${syllabus.pending.sessions} ${syllabus.pending.sessions === 1 ? "sessão registrada" : "sessões registradas"}` : ""} vão embora, sem volta.`
          : undefined
      }
    >
      <div className="flex gap-2">
        <Button variant="quiet" className="flex-1" onClick={syllabus.cancelDelete}>
          Cancelar
        </Button>
        <Button className="flex-1" onClick={() => void syllabus.confirmDelete()}>
          Excluir
        </Button>
      </div>
    </BottomSheet>
  );

  return (
    <div className={mobile ? "flex flex-col gap-4" : "flex h-full min-h-0 flex-col gap-3.5"}>
      <ExamForm key={view.exam.id} exam={view.exam} syllabus={syllabus} />
      {mobile ? (
        <>
          <div className="rounded-[12px] border-[2.5px] border-ink bg-paper-raised p-3.5">
            <FlourishHeading title="Matérias" as="h2" className="mb-2.5" />
            {list}
          </div>
          <BottomSheet open={open && Boolean(view.current)} onOpenChange={setOpen} title={view.current?.name ?? "Matéria"}>
            {view.current && <SubjectPanel key={view.current.id} view={view} syllabus={syllabus} />}
          </BottomSheet>
        </>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[310px_minmax(0,1fr)] gap-4">
          <section className="flex h-full min-h-0 flex-col rounded-[12px] border-[2.5px] border-ink bg-paper-raised p-3.5">
            <FlourishHeading title="Matérias" as="h2" className="mb-2 flex-none" />
            {list}
          </section>
          {view.current ? (
            <section className="flex h-full min-h-0 flex-col rounded-[12px] border-[2.5px] border-ink bg-paper-raised p-4">
              <FlourishHeading title={view.current.name} as="h2" className="mb-3 flex-none" />
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                <SubjectPanel key={view.current.id} view={view} syllabus={syllabus} />
              </div>
            </section>
          ) : (
            <section className="grid place-items-center rounded-[12px] border-[2.5px] border-ink bg-paper-raised p-6 text-sm text-ink-muted">
              Acrescente a primeira matéria à esquerda.
            </section>
          )}
        </div>
      )}
      {confirm}
    </div>
  );
}
