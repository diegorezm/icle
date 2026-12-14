import { Button, Field, IconButton, ListRow, Stamp } from "@icle/ui";
import clsx from "clsx";
import { type FormEvent, useState } from "react";
import type { Syllabus } from "../hooks/useSyllabus";

type View = NonNullable<Syllabus["view"]>;

/** Matéria escolhida: peso e árvore de assuntos. */
export function SubjectPanel({ view, syllabus }: { view: View; syllabus: Syllabus }) {
  const subject = view.current!;
  const [weights, setWeights] = useState({
    questions: subject.questions ? String(subject.questions) : "",
    points: subject.pointsPerQuestion ? String(subject.pointsPerQuestion) : "",
    weight: subject.directWeight ? String(subject.directWeight) : "",
  });
  const [newTopic, setNewTopic] = useState("");
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [childOf, setChildOf] = useState<string | null>(null);
  const query = filter.trim().toLocaleLowerCase("pt-BR");
  const visibleTopics = query
    ? view.topics.filter((t) => t.name.toLocaleLowerCase("pt-BR").includes(query))
    : view.topics;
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
  };
  const submitTopic = (event: FormEvent) => {
    event.preventDefault();
    syllabus.addTopic(subject.id, newTopic, childOf ?? undefined);
    setNewTopic("");
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        <Field label="Questões" type="number" min={0} value={weights.questions} onChange={(e) => setWeights({ ...weights, questions: e.target.value, weight: "" })} onBlur={saveWeights} />
        <Field label="Pontos cada" type="number" min={0} step="0.5" value={weights.points} onChange={(e) => setWeights({ ...weights, points: e.target.value, weight: "" })} onBlur={saveWeights} />
        <Field label="Ou peso" type="number" min={0} value={weights.weight} onChange={(e) => setWeights({ questions: "", points: "", weight: e.target.value })} onBlur={saveWeights} />
      </div>
      <p className="text-xs text-ink-muted">Peso efetivo: {subject.weight}. Ele decide quanto tempo a matéria ganha na jornada.</p>
      {view.topics.length > 5 && (
        <Field
          label="Filtrar assuntos"
          type="search"
          placeholder="Buscar por nome..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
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
                  <IconButton icon="pencil" label={`Renomear ${topic.name}`} onClick={() => setEditing({ id: topic.id, name: topic.name })} />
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
                    setEditing(null);
                  }}
                  className="flex gap-2"
                >
                  <input
                    aria-label="Novo nome"
                    autoFocus
                    className="min-h-11 flex-1 rounded-control border-2 border-ink bg-paper-raised px-2"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setEditing(null);
                    }}
                    onBlur={() => {
                      if (editing.name.trim()) syllabus.renameTopic(topic.id, editing.name);
                      setEditing(null);
                    }}
                  />
                </form>
              ) : (
                <span className={clsx("flex gap-2", topic.depth && "pl-6")}>
                  <span className="text-xs text-ink-muted">{topic.depth ? "·" : pos + 1}</span>
                  {topic.name}
                </span>
              )}
            </ListRow>
          );
        })}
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
