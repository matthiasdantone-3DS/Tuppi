import { BellRing, CalendarDays } from 'lucide-react';

type PageTopProps = {
  todayLine: string;
  alertCount: number;
  onReminders: () => void;
};

export function PageTop({ todayLine, alertCount, onReminders }: PageTopProps) {
  return (
    <div className="page-top">
      <span className="date-line">
        <CalendarDays size={15} aria-hidden="true" />
        {todayLine}
      </span>
      <button type="button" className={`reminder-pill ${alertCount > 0 ? 'has-alert' : ''}`} onClick={onReminders}>
        <BellRing size={16} aria-hidden="true" />
        {alertCount > 0 ? `${alertCount} da controllare` : 'Promemoria'}
      </button>
    </div>
  );
}
