import { useScheduleCalendar } from "@global/schedule/useScheduleCalendar";
import { WeekCalendar } from "@global/schedule/WeekCalendar";

/** Conteúdo da Agenda da Semana montado sob demanda quando o modal na Home é aberto. */
export default function HomeAgendaContent({
  initialDate,
  onStartStudy,
}: {
  initialDate?: string;
  onStartStudy: () => void;
}) {
  const cal = useScheduleCalendar(initialDate);
  return <WeekCalendar cal={cal} onStartStudy={onStartStudy} />;
}
