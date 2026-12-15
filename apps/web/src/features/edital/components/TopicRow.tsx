import { extractSafeLinks } from "@global/utils/links";
import { Button, Field, Icon, IconButton, Stamp, TextAreaField } from "@icle/ui";
import clsx from "clsx";
import { type FormEvent, useState } from "react";
import type { Syllabus } from "../hooks/useSyllabus";

type TopicItem = NonNullable<Syllabus["view"]>["topics"][number];

/**
 * Linha de assunto escaneável: fechada mostra apenas número, nome, selo e
 * indicador de roteiro; ao clicar, abre o roteiro completo e as ações.
 */
export function TopicRow({
  topic,
  pos,
  total,
  expanded,
  onToggle,
  onAddChild,
  syllabus,
}: {
  topic: TopicItem;
  pos: number;
  total: number;
  expanded: boolean;
  onToggle: () => void;
  onAddChild: () => void;
  syllabus: Syllabus;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(topic.name);
  const [note, setNote] = useState(topic.note);

  const links = extractSafeLinks(topic.note);

  const startEdit = () => {
    setName(topic.name);
    setNote(topic.note);
    setEditing(true);
  };

  const saveEdit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) syllabus.renameTopic(topic.id, name);
    syllabus.saveTopicNote(topic.id, note);
    setEditing(false);
  };

  return (
    <div
      className={clsx(
        "border-b-[1.5px] border-dashed border-rule last:border-b-0",
        topic.depth > 0 && "pl-6",
      )}
    >
      <button
        type="button"
        onClick={() => {
          setEditing(false);
          onToggle();
        }}
        aria-expanded={expanded}
        className={clsx(
          "flex min-h-11 w-full items-center gap-3 rounded-control px-2 py-2.5 text-left transition-colors",
          expanded ? "bg-paper-raised/90" : "hover:bg-paper-raised/60",
        )}
      >
        <span className="w-5 shrink-0 text-right text-xs font-bold tabular-nums text-ink-muted">
          {topic.depth ? "·" : pos + 1}
        </span>
        <span className="min-w-0 flex-1 text-[15px] font-bold leading-snug text-ink">
          {topic.name}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {topic.studied && <Stamp>Estudado</Stamp>}
          {topic.note && (
            <Icon
              name="scroll"
              className="size-4 text-teal-strong"
              title="Assunto com roteiro anotado"
            />
          )}
          <Icon
            name="caret"
            className={clsx("size-4 text-ink-muted transition-transform", expanded && "rotate-180")}
          />
        </span>
      </button>

      {expanded && (
        <div className="mb-3 mt-1 ml-2 rounded-control border-2 border-rule bg-paper-sunken p-3.5 sm:ml-7">
          {editing ? (
            <form onSubmit={saveEdit} className="flex flex-col gap-2.5">
              <Field
                label="Nome do assunto"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditing(false);
                }}
              />
              <TextAreaField
                label="Roteiro, aula ou link (opcional)"
                placeholder="Ex.: Cap. 3, aula 4 ou link do material"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditing(false);
                }}
              />
              <div className="flex justify-end gap-2">
                <Button variant="quiet" onClick={() => setEditing(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Salvar</Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-3">
              {topic.note ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{topic.note}</p>
              ) : (
                <p className="text-sm text-ink-muted">Sem roteiro anotado neste assunto.</p>
              )}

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

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-rule pt-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button variant="quiet" onClick={startEdit}>
                    <span className="flex items-center gap-1.5">
                      <Icon name="pencil" className="size-4" /> Editar
                    </span>
                  </Button>
                  {topic.depth === 0 && (
                    <Button variant="quiet" onClick={onAddChild}>
                      <span className="flex items-center gap-1.5">
                        <Icon name="plus" className="size-4" /> Subassunto
                      </span>
                    </Button>
                  )}
                  <IconButton
                    icon="caret"
                    className="rotate-180"
                    label={`Subir ${topic.name}`}
                    disabled={pos === 0}
                    onClick={() => syllabus.moveTopic(topic.id, -1)}
                  />
                  <IconButton
                    icon="caret"
                    label={`Descer ${topic.name}`}
                    disabled={pos === total - 1}
                    onClick={() => syllabus.moveTopic(topic.id, 1)}
                  />
                </div>
                <Button
                  variant="quiet"
                  className="text-rose-strong"
                  onClick={() => syllabus.askDelete("topic", topic.id, topic.name)}
                >
                  Excluir
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
