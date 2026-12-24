import { formatDuration } from "@global/utils/format";
import { Button, Icon, TextAreaField } from "@icle/ui";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { type FormEvent, useState } from "react";
import type { Study } from "../hooks/useStudy";

/**
 * Guia do bloco atual: recolhido por padrão em uma faixa limpa de 1 linha para
 * manter foco no cronômetro; expande com sugestão, última sessão e roteiro completo.
 */
export function StudyGuideCard({ study, defaultOpen = false }: { study: Study; defaultOpen?: boolean }) {
  const { guide, active, subject } = study;
  const targetId = `${active?.subjectId ?? ""}:${active?.topicId ?? ""}`;
  const [open, setOpen] = useState(defaultOpen);
  const [editing, setEditing] = useState<{
    targetId: string;
    topicNote: string;
    subjectNote: string;
  } | null>(null);

  if (!subject) return null;

  const isEditing = editing?.targetId === targetId;
  const links = [
    ...guide.topicLinks,
    ...guide.subjectLinks.filter((l) => !guide.topicLinks.some((t) => t.href === l.href)),
  ];
  const hasNotes = Boolean(guide.topicNote || guide.subjectNote);
  const hasSuggestionMismatch = Boolean(guide.suggestion && active?.type !== guide.suggestion.type);

  const summaryTitle = hasNotes
    ? "Roteiro e material"
    : guide.lastSession
      ? "Onde você parou"
      : "Roteiro e material";

  const summaryHint = hasSuggestionMismatch && guide.suggestion
    ? `Sugestão: ${guide.suggestion.type}`
    : hasNotes
      ? guide.topicNote && guide.subjectNote
        ? "Assunto e matéria"
        : guide.topicNote
          ? "Nota do assunto"
          : "Nota da matéria"
      : "Adicionar anotação ou link";

  const openEditor = () => {
    setOpen(true);
    setEditing({
      targetId,
      topicNote: guide.topicNote,
      subjectNote: guide.subjectNote,
    });
  };

  const saveNotes = (event: FormEvent) => {
    event.preventDefault();
    if (!isEditing) return;
    if (guide.hasTopic) study.saveTopicNote(editing.topicNote);
    study.saveSubjectNote(editing.subjectNote);
    setEditing(null);
  };

  return (
    <section
      aria-label="Guia do estudo"
      className="w-full rounded-control border-2 border-rule bg-paper-sunken text-left text-sm"
    >
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (open) setEditing(null);
        }}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-paper-raised/60"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Icon name="scroll" className="size-4 text-teal-strong" />
          <span className="truncate font-extrabold text-ink">{summaryTitle}</span>
          <span className="hidden truncate text-xs text-ink-muted sm:inline">· {summaryHint}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-teal-strong">
          <span>{open ? "Ocultar" : "Ver"}</span>
          <Icon
            name="caret"
            className={clsx("size-4 transition-transform", open && "rotate-180")}
          />
        </span>
      </button>

      {open && (
        <div className="flex flex-col gap-3 border-t border-dashed border-rule px-3.5 py-3">
          {guide.suggestion && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-extrabold text-ink">Sugestão: {guide.suggestion.type}</span>
                <span className="text-ink-muted"> · {guide.suggestion.reason}</span>
              </div>
              {hasSuggestionMismatch && (
                <button
                  type="button"
                  onClick={() => study.changeType(guide.suggestion!.type)}
                  className="min-h-11 rounded-chip border-2 border-ink bg-paper-raised px-3 text-xs font-extrabold text-ink hover:bg-card-now"
                >
                  Usar {guide.suggestion.type}
                </button>
              )}
            </div>
          )}

          {guide.lastSession && (
            <div className={clsx(guide.suggestion && "border-t border-dashed border-rule pt-2.5")}>
              <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-muted">
                Onde você parou
              </p>
              <p className="mt-0.5 text-ink">
                <b>{guide.lastSession.when}</b> · {guide.lastSession.type} (
                {formatDuration(guide.lastSession.minutes)})
                {guide.lastSession.accuracy !== undefined
                  ? ` · ${guide.lastSession.accuracy}% de acertos`
                  : ""}
                {!guide.lastSession.isSameTopic && guide.lastSession.topicName ? (
                  <span className="text-ink-muted"> · em {guide.lastSession.topicName}</span>
                ) : null}
              </p>
              {guide.lastSession.note && (
                <p className="mt-1.5 whitespace-pre-line rounded-control border border-rule bg-paper-raised px-3 py-2 text-ink italic">
                  “{guide.lastSession.note}”
                </p>
              )}
            </div>
          )}

          <div
            className={clsx(
              (guide.suggestion || guide.lastSession) && "border-t border-dashed border-rule pt-2.5",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-muted">
                Roteiro e material
              </p>
              {!isEditing && (
                <button
                  type="button"
                  onClick={openEditor}
                  className="min-h-11 px-1 text-xs font-extrabold text-teal-strong underline"
                >
                  {hasNotes ? "Editar roteiro" : "Adicionar roteiro ou link"}
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={saveNotes} className="mt-1.5 flex flex-col gap-2">
                {guide.hasTopic && !guide.isGenericOnly && (
                  <TextAreaField
                    label={`Roteiro de ${study.topic ?? "assunto"}`}
                    placeholder="Ex.: Aula 4, ler cap. 3 ou colar link do material"
                    rows={3}
                    value={editing.topicNote}
                    onChange={(e) => setEditing({ ...editing, topicNote: e.target.value })}
                  />
                )}
                <TextAreaField
                  label={`Material geral de ${subject.name}`}
                  placeholder="Ex.: Link do curso, livro, playlist ou plano da matéria"
                  rows={3}
                  value={editing.subjectNote}
                  onChange={(e) => setEditing({ ...editing, subjectNote: e.target.value })}
                />
                <div className="flex justify-end gap-2">
                  <Button variant="quiet" onClick={() => setEditing(null)}>
                    Cancelar
                  </Button>
                  <Button type="submit">Salvar roteiro</Button>
                </div>
              </form>
            ) : hasNotes ? (
              <div className="mt-1 flex flex-col gap-2.5">
                {guide.topicNote && (
                  <p className="whitespace-pre-line leading-relaxed text-ink">{guide.topicNote}</p>
                )}
                {guide.subjectNote &&
                  (guide.topicNote ? (
                    <details className="rounded-control border border-rule bg-paper-raised/60 px-3 py-2">
                      <summary className="cursor-pointer text-xs font-extrabold text-ink-muted">
                        Roteiro geral de {subject.name}
                      </summary>
                      <p className="mt-1.5 whitespace-pre-line leading-relaxed text-ink-muted">
                        {guide.subjectNote}
                      </p>
                    </details>
                  ) : (
                    <p className="whitespace-pre-line leading-relaxed text-ink-muted">
                      {guide.subjectNote}
                    </p>
                  ))}
                {links.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-control border-2 border-ink bg-paper-raised px-3 text-xs font-extrabold text-teal-strong hover:bg-card-now"
                      >
                        <Icon name="book" className="size-3.5" />
                        Abrir {link.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-0.5 text-xs text-ink-muted">
                {guide.isGenericOnly ? (
                  <>
                    Ainda sem assuntos ou roteiro nesta matéria. Crie um assunto abaixo ou peça ao{" "}
                    <Link to="/oraculo" className="font-bold text-teal-strong underline">
                      Oráculo
                    </Link>{" "}
                    para montar seu plano.
                  </>
                ) : (
                  "Anote aqui o livro, aula ou link que você usa para começar sem pensar."
                )}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
