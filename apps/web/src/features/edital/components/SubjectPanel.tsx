import { extractSafeLinks } from "@global/utils/links";
import { Button, Chip, Field, Icon, TextAreaField } from "@icle/ui";
import { type FormEvent, useRef, useState } from "react";
import type { Syllabus } from "../hooks/useSyllabus";
import { TopicRow } from "./TopicRow";

type View = NonNullable<Syllabus["view"]>;
type TopicFilter = "all" | "pending" | "studied";
type Drawer = "none" | "guide" | "settings";
type WeightsDraft = { id: string; weight: string; questions: string; points: string };

/** Matéria escolhida: resumo compacto, roteiro/ajustes sob demanda e lista limpa de assuntos. */
export function SubjectPanel({ view, syllabus }: { view: View; syllabus: Syllabus }) {
  const subject = view.current!;
  const [drawer, setDrawer] = useState<Drawer>("none");
  const [editingNote, setEditingNote] = useState(false);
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
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [childOf, setChildOf] = useState<string | null>(null);
  const addFormRef = useRef<HTMLFormElement>(null);

  const query = filter.trim().toLocaleLowerCase("pt-BR");
  const visibleTopics = view.topics.filter((t) => {
    if (statusFilter === "pending" && t.studied) return false;
    if (statusFilter === "studied" && !t.studied) return false;
    if (query) {
      const inName = t.name.toLocaleLowerCase("pt-BR").includes(query);
      const inNote = t.note.toLocaleLowerCase("pt-BR").includes(query);
      if (!inName && !inNote) return false;
    }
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
    setChildOf(null);
  };

  const studiedCount = view.topics.filter((t) => t.studied).length;
  const pendingCount = view.topics.length - studiedCount;
  const weightSummary = subject.questions
    ? `${subject.questions} questões × ${subject.pointsPerQuestion ?? 1} pt · peso ${subject.weight}`
    : `Peso ${subject.weight}`;

  const toggleDrawer = (target: Exclude<Drawer, "none">) => {
    setEditingNote(false);
    setDrawer((current) => (current === target ? "none" : target));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-dashed border-rule pb-3">
        <p className="text-sm text-ink-muted">
          <b className="font-bold text-ink">{studiedCount}</b> de {view.topics.length} estudados · {weightSummary}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Chip pressed={drawer === "guide"} onClick={() => toggleDrawer("guide")}>
            <span className="flex items-center gap-1.5">
              <Icon name="scroll" className="size-4" />
              {subject.note.trim() ? "Roteiro" : "Adicionar roteiro"}
            </span>
          </Chip>
          <Chip pressed={drawer === "settings"} onClick={() => toggleDrawer("settings")}>
            Ajustes
          </Chip>
        </div>
      </div>

      {drawer === "guide" && (
        <div className="flex flex-col gap-2.5 rounded-control border-2 border-rule bg-paper-sunken p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-muted">
              Roteiro e material da matéria
            </span>
            {!editingNote && (
              <button
                type="button"
                onClick={() => setEditingNote(true)}
                className="min-h-11 px-1 text-xs font-extrabold text-teal-strong underline"
              >
                {subject.note.trim() ? "Editar" : "Escrever"}
              </button>
            )}
          </div>
          {editingNote ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                syllabus.saveSubject(subject.id, { note: subjectNote });
                setNoteDraft(null);
                setEditingNote(false);
              }}
              className="flex flex-col gap-2"
            >
              <TextAreaField
                label="Material / Roteiro"
                placeholder="Ex.: Link do curso, livro, playlist ou o que priorizar nessa matéria"
                rows={4}
                value={subjectNote}
                onChange={(e) => setNoteDraft({ id: subject.id, value: e.target.value })}
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button
                  variant="quiet"
                  onClick={() => {
                    setNoteDraft(null);
                    setEditingNote(false);
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit">Salvar roteiro</Button>
              </div>
            </form>
          ) : subject.note.trim() ? (
            <>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{subject.note}</p>
              {subjectLinks.length > 0 && (
                <div className="flex flex-wrap gap-2">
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
            </>
          ) : (
            <p className="text-sm text-ink-muted">
              Nenhum roteiro anotado ainda. Guarde aqui o curso, livro ou foco geral da matéria.
            </p>
          )}
        </div>
      )}

      {drawer === "settings" && (
        <div className="flex flex-col gap-3 rounded-control border-2 border-rule bg-paper-sunken p-3.5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="Peso direto"
              type="number"
              min={1}
              placeholder={String(subject.weight)}
              value={weights.weight}
              onChange={(e) => setWeightsDraft({ id: subject.id, weight: e.target.value, questions: "", points: "" })}
              onBlur={saveWeights}
            />
            <Field
              label="Questões na prova"
              type="number"
              min={0}
              value={weights.questions}
              onChange={(e) => setWeightsDraft({ ...weights, id: subject.id, questions: e.target.value, weight: "" })}
              onBlur={saveWeights}
            />
            <Field
              label="Pontos por questão"
              type="number"
              min={0}
              step="0.5"
              value={weights.points}
              onChange={(e) => setWeightsDraft({ ...weights, id: subject.id, points: e.target.value, weight: "" })}
              onBlur={saveWeights}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">
              Peso efetivo: <b>{subject.weight}</b>. Quanto maior o peso, mais tempo na jornada.
            </p>
            <Button
              variant="quiet"
              className="text-rose-strong"
              onClick={() => syllabus.askDelete("subject", subject.id, subject.name)}
            >
              Excluir matéria
            </Button>
          </div>
        </div>
      )}

      {view.topics.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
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
            <input
              type="search"
              aria-label="Buscar assunto"
              placeholder="Buscar assunto ou roteiro..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="min-h-11 w-full rounded-control border-2 border-ink bg-paper-raised px-3 text-sm text-ink placeholder:text-ink-muted sm:w-60"
            />
          )}
        </div>
      )}

      <div className="flex flex-col">
        {visibleTopics.map((topic) => {
          const { pos, total } = siblingPos.get(topic.id) ?? { pos: 0, total: 1 };
          return (
            <TopicRow
              key={topic.id}
              topic={topic}
              pos={pos}
              total={total}
              expanded={expandedId === topic.id}
              onToggle={() => setExpandedId((id) => (id === topic.id ? null : topic.id))}
              onAddChild={() => {
                setChildOf(topic.id);
                setTimeout(() => addFormRef.current?.querySelector("input")?.focus(), 0);
              }}
              syllabus={syllabus}
            />
          );
        })}
        {visibleTopics.length === 0 && view.topics.length > 0 && (
          <p className="py-4 text-sm text-ink-muted">Nenhum assunto corresponde a esse filtro.</p>
        )}
      </div>

      <form ref={addFormRef} onSubmit={submitTopic} className="flex items-end gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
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
    </div>
  );
}
