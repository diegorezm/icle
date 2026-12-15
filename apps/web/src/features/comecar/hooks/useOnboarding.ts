import {
  CATALOG_CATEGORIES,
  type CatalogCategory,
  EXAM_CATALOG,
  isDateKey,
  type StarterSubject,
  type StarterTopic,
  startExam,
  type StudyKind,
} from "@icle/domain";
import { useStoreActions } from "@global/store/useStore";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export type Step = 1 | 2 | 3;
export type StartMode = "scratch" | "template";
export const HOUR_OPTIONS = [6, 10, 15, 20, 30];

export const KIND_OPTIONS: { value: StudyKind; label: string }[] = [
  { value: "general", label: "Estudo livre" },
  { value: "exam", label: "Prova ou concurso" },
  { value: "course", label: "Faculdade ou curso" },
  { value: "certification", label: "Certificação" },
];

type DraftSubject = {
  key: string;
  name: string;
  note?: string;
  topics: StarterTopic[];
  questions?: number;
  weight?: number;
};

let counter = 0;
const draft = (subject: StarterSubject): DraftSubject => ({
  key: `m${(counter += 1)}`,
  name: subject.name,
  note: subject.note,
  topics: subject.topics ?? [],
  questions: subject.questions,
  weight: subject.weight,
});

/** Nova campanha de estudo em três passos: o que estudar, quanto tempo e quais matérias. */
export function useOnboarding() {
  const store = useStoreActions();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(1);
  const [mode, setMode] = useState<StartMode>("scratch");
  const [category, setCategory] = useState<CatalogCategory>("Concursos");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [board, setBoard] = useState<string | undefined>();
  const [kind, setKind] = useState<StudyKind>("general");
  const [examDate, setExamDate] = useState("");
  const [hours, setHours] = useState(10);
  const [subjects, setSubjects] = useState<DraftSubject[]>([]);
  const [newSubject, setNewSubject] = useState("");
  const [error, setError] = useState("");

  const startFromScratch = () => {
    setMode("scratch");
    setSelectedTemplateId(null);
    setBoard(undefined);
    setError("");
  };

  const pickTemplate = (templateId: string) => {
    const template = EXAM_CATALOG.find((item) => item.id === templateId);
    if (!template) return;
    setMode("template");
    setSelectedTemplateId(template.id);
    setName(template.name);
    setRole(template.role ?? "");
    setBoard(template.board);
    setKind(template.kind);
    setSubjects(template.subjects.map(draft));
    setError("");
  };

  const next = () => {
    setError("");
    if (step === 1) {
      if (!name.trim()) return setError("Diga o nome da campanha ou o que você vai estudar.");
      if (examDate && !isDateKey(examDate)) return setError("Use uma data válida.");
      return setStep(2);
    }
    if (step === 2) {
      if (!(hours >= 1 && hours <= 112)) return setError("Escolha entre 1 e 112 horas por semana.");
      return setStep(3);
    }
  };

  const addSubject = () => {
    const parts = newSubject
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (!parts.length) return;
    setSubjects((list) => [...list, ...parts.map((part) => draft({ name: part }))]);
    setNewSubject("");
    setError("");
  };

  const finish = async () => {
    const pending = newSubject
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => draft({ name: part }));
    const allSubjects = [...subjects, ...pending];
    if (!allSubjects.length) return setError("Acrescente pelo menos uma matéria.");
    store.update((data) =>
      startExam(data, {
        name,
        role,
        board,
        kind,
        examDate: examDate || undefined,
        hoursPerWeek: hours,
        subjects: allSubjects.map((s) => ({
          name: s.name,
          topics: s.topics,
          questions: s.questions,
          weight: s.weight,
        })),
      }),
    );
    await navigate({ to: "/" });
  };

  const templates = EXAM_CATALOG.filter((item) => item.category === category);

  return {
    step,
    back: () => setStep((s) => (s > 1 ? ((s - 1) as Step) : s)),
    next,
    finish,
    error,
    mode,
    setMode,
    startFromScratch,
    categories: CATALOG_CATEGORIES,
    category,
    setCategory,
    templates,
    selectedTemplateId,
    pickTemplate,
    name,
    setName,
    role,
    setRole,
    kind,
    setKind,
    examDate,
    setExamDate,
    hours,
    setHours,
    subjects,
    removeSubject: (key: string) => setSubjects((list) => list.filter((s) => s.key !== key)),
    newSubject,
    setNewSubject,
    addSubject,
  };
}
