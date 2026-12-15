import { extractSafeLinks } from "@global/utils/links";
import { Button, Chip, Field, Icon, IconButton, ListRow, Stamp, TextAreaField } from "@icle/ui";
import clsx from "clsx";
import { type FormEvent, useState } from "react";
import type { Syllabus } from "../hooks/useSyllabus";

type View = NonNullable<Syllabus["view"]>;
type TopicFilter = "all" | "pending" | "studied";
type WeightsDraft = { id: string; weight: string; questions: string; points: string };

/** Matéria escolhida: prioridade/peso, roteiro/material e árvore de assuntos. */
export function SubjectPanel({ view, syllabus }: { view: View; syllabus: Syllabus }) {
  const subject = view.current!;
  const [weightsDraft, setWeightsDraft] = useState<WeightsDraft | null>(null);
  const weights =
    weightsDraft?.id === subject.id
      ? weightsDraft
      : {
          id: subject.id,
          weight: subject.directWeight ? String(subject.directWeight) : "",
          questions: subject.questions ? String(subject.questions) : "",
          points: subject.pointsPerQuestion ? String(subject.pointsPerQuestion) : "",
        };

  const [noteDraft, setNoteDraft] = useState<{ id: string; value: string } | null>(null);
  const subjectNote = noteDraft?.id === subject.id ? noteDraft.value : subject.note;
  const subjectLinks = extractSafeLinks(subjectNote);

  const [newTopic, setNewTopic] = useState("");
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<TopicFilter>("all");
  const [editing, setEditing] = useState<{ id: string; name: string; note: string } | null>(null);
  const [childOf, setChildOf] = useState<string | null>(null);

  const query = filter.trim().toLocaleLowerCase("pt-BR");
  const visibleTopics = view.topics.filter((t) => {
    if (statusFilter === "pending" && t.studied) return false;
    if (statusFilter === "studied" && !t.studied) return false;
    if (query && !t.name.toLocaleLowerCase("pt-BR").includes(query)) return false;
    return true;
  });

  const siblingPos = new Map<string, { pos: number; total: number }>();
  const siblingsByParent = new Map<string, string[]>();
  for (const t of view.topics) {
    const key = t.parentId ?? "";
    const list = siblingsByParent.get(key) ?? [];
    list.push(t.id);
    siblingsByParent.set(key, list);
  }
  for (const list of siblingsByParent.values()) {
    for (let i = 0; i < list.length; i += 1) siblingPos.set(list[i], { pos: i, total: list.length });
  }

  const saveWeights = () => {
    const q = Number(weights.questions);
    const p = Number(weights.points);
    const w = Number(weights.weight);
    if (w > 0) syllabus.saveSubject(subject.id, { weight: w });
    else if (q > 0) syllabus.saveSubject(subject.id, { questions: q, pointsPerQuestion: p > 0 ? p : 1 });
    setWeightsDraft(null);
  };

  const submitTopic = (event: FormEvent) => {
    event.preventDefault();
    syllabus.addTopic(subject.id, newTopic, childOf ?? undefined);
    setNewTopic("");
  };

  const studiedCount = view.topics.filter((t) => t.studied).length;
  const pendingCount = view.topics.length - studiedCount;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,220px)_1fr] sm:items-end">
        <Field
          label="Peso / Prioridade"
          type="number"
          min={1}
          placeholder={String(subject.weight)}
          value={weights.weight}
          onChange={(e) => setWeightsDraft({ id: subject.id, weight: e.target.value, questions: "", points: "" })}
          onBlur={saveWeights}
        />
        <p className="text-xs text-ink-muted sm:pb-2">
          Peso efetivo: <b>{subject.weight}</b>. Quanto maior o peso, mais tempo a matéria ganha na jornada.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <TextAreaField
          label="Material / Roteiro da matéria (opcional)"
          placeholder="Ex.: Link do curso, livro, playlist ou o que estudar nessa matéria"
          rows={2}
          value={subjectNote}
          onChange={(e) => setNoteDraft({ id: subject.id, value: e.target.value })}
          onBlur={() => {
            if (noteDraft?.id === subject.id && noteDraft.value.trim() !== subject.note.trim()) {
              syllabus.saveSubject(subject.id, { note: noteDraft.value });
            }
            setNoteDraft(null);
          }}
        />
        {subjectLinks.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {subjectLinks.map((link) => (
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

      <details
        open={Boolean(subject.questions)}
        className="rounded-control border-2 border-rule bg-paper-sunken px-3 py-2"
      >
        <summary className="cursor-pointer text-xs font-extrabold text-ink-muted">
          Calcular por questões da prova (opcional)
        </summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Field
            label="Questões"
            type="number"
            min={0}
            value={weights.questions}
            onChange={(e) => setWeightsDraft({ ...weights, id: subject.id, questions: e.target.value, weight: "" })}
            onBlur={saveWeights}
          />
          <Field
            label="Pontos cada"
            type="number"
            min={0}
            step="0.5"
            value={weights.points}
            onChange={(e) => setWeightsDraft({ ...weights, id: subject.id, points: e.target.value, weight: "" })}
            onBlur={saveWeights}
          />
        </div>
      </details>

      {view.topics.length > 0 && (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
            <Chip pressed={statusFilter === "all"} onClick={() => setStatusFilter("all")}>
              Todos ({view.topics.length})
            </Chip>
            <Chip pressed={statusFilter === "pending"} onClick={() => setStatusFilter("pending")}>
              Pendentes ({pendingCount})
            </Chip>
            <Chip pressed={statusFilter === "studied"} onClick={() => setStatusFilter("studied")}>
              Estudados ({studiedCount})
            </Chip>
          </div>
          {view.topics.length > 5 && (
            <Field
              label="Buscar assunto"
              type="search"
              placeholder="Filtrar por nome..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full sm:w-56"
            />
          )}
        </div>
      )}

      <div>
        {visibleTopics.map((topic) => {
          const { pos, total } = siblingPos.get(topic.id) ?? { pos: 0, total: 1 };
          return (
            <ListRow
              key={topic.id}
              aside={
                <span className="flex items-center">
                  {topic.studied && <Stamp>Estudado</Stamp>}
                  <IconButton icon="caret" className="rotate-180" label="Subir" disabled={pos === 0} onClick={() => syllabus.moveTopic(topic.id, -1)} />
                  <IconButton icon="caret" label="Descer" disabled={pos === total - 1} onClick={() => syllabus.moveTopic(topic.id, 1)} />
                  <IconButton icon="pencil" label={`Editar ${topic.name}`} onClick={() => setEditing({ id: topic.id, name: topic.name, note: topic.note })} />
                  {topic.depth === 0 && (
                    <IconButton icon="plus" label={`Subassunto em ${topic.name}`} onClick={() => setChildOf(topic.id)} />
                  )}
                  <IconButton icon="trash" tone="danger" label={`Excluir ${topic.name}`} onClick={() => syllabus.askDelete("topic", topic.id, topic.name)} />
                </span>
              }
            >
              {editing?.id === topic.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (editing.name.trim()) syllabus.renameTopic(topic.id, editing.name);
                    syllabus.saveTopicNote(topic.id, editing.note);
                    setEditing(null);
                  }}
                  className="flex flex-col gap-2 py-1"
                >
                  <input
                    aria-label="Nome do assunto"
                    autoFocus
                    className="min-h-11 w-full rounded-control border-2 border-ink bg-paper-raised px-2"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setEditing(null);
                    }}
                  />
                  <input
                    aria-label="Roteiro ou link do assunto"
                    placeholder="Roteiro, aula ou link (opcional)"
                    className="min-h-11 w-full rounded-control border-2 border-rule bg-paper-raised px-2 text-sm"
                    value={editing.note}
                    onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setEditing(null);
                    }}
                  />
                  <div className="flex gap-2">
                    <Button type="submit">Salvar</Button>
                    <Button variant="quiet" onClick={() => setEditing(null)}>
                      Cancelar
                    </Button>
                  </div>
                </form>
              ) : (
                <div className={clsx("flex flex-col", topic.depth && "pl-6")}>
                  <span className="flex gap-2">
                    <span className="text-xs text-ink-muted">{topic.depth ? "·" : pos + 1}</span>
                    <span>{topic.name}</span>
                  </span>
                  {topic.note && (
                    <span className="mt-0.5 pl-4 text-xs text-ink-muted line-clamp-2">{topic.note}</span>
                  )}
                </div>
              )}
            </ListRow>
          );
        })}
        {visibleTopics.length === 0 && view.topics.length > 0 && (
          <p className="py-3 text-sm text-ink-muted">Nenhum assunto corresponde a esse filtro.</p>
        )}
      </div>
      <form onSubmit={submitTopic} className="flex items-end gap-2">
        <Field
          className="flex-1"
          label={childOf ? `Subassunto de ${view.topics.find((t) => t.id === childOf)?.name}` : "Novo assunto"}
          value={newTopic}
          onChange={(e) => setNewTopic(e.target.value)}
        />
        <Button type="submit" variant="quiet">
          Pôr
        </Button>
        {childOf && (
          <Button variant="quiet" onClick={() => setChildOf(null)}>
            Cancelar
          </Button>
        )}
      </form>
      <div className="flex justify-end">
        <Button variant="quiet" className="text-rose-strong" onClick={() => syllabus.askDelete("subject", subject.id, subject.name)}>
          Excluir matéria
        </Button>
      </div>
    </div>
  );
}
