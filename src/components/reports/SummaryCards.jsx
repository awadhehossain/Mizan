import { CheckIcon, FlameIcon, MinusIcon, PlusIcon } from '../ui/Icons.jsx';
import StarIcon from '../ui/StarIcon.jsx';

function Card({ label, value, sub, icon: Icon, tone }) {
  const tones = {
    good: 'text-jade-600 dark:text-jade-300',
    bad: 'text-rose-700 dark:text-rose-300',
    gold: 'text-gold-600 dark:text-gold-300',
    plain: 'text-navy-900 dark:text-ivory-50',
  };
  return (
    <div className="plain-card flex flex-col gap-1 p-4">
      <div className="flex items-center justify-between">
        <span className="label mb-0">{label}</span>
        <Icon className={`h-4 w-4 ${tones[tone]}`} />
      </div>
      <p className={`font-display text-3xl font-bold ${tones[tone]}`}>{value}</p>
      <p className="muted text-xs">{sub}</p>
    </div>
  );
}

export default function SummaryCards({ report }) {
  const t = report.totals;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      <Card label="Good points" value={t.good} sub={`${t.goodCount} good deed${t.goodCount === 1 ? '' : 's'}`} icon={PlusIcon} tone="good" />
      <Card label="Bad points" value={t.bad} sub={`${t.badCount} bad deed${t.badCount === 1 ? '' : 's'}`} icon={MinusIcon} tone="bad" />
      <Card
        label="Net score"
        value={t.net > 0 ? `+${t.net}` : t.net}
        sub="good − bad"
        icon={StarIcon}
        tone={t.net > 0 ? 'good' : t.net < 0 ? 'bad' : 'plain'}
      />
      <Card
        label="Goal completion"
        value={report.completion == null ? '—' : `${report.completion}%`}
        sub="of days met the daily goal"
        icon={CheckIcon}
        tone="gold"
      />
      <Card
        label="Best streak"
        value={report.bestStreak}
        sub={`day${report.bestStreak === 1 ? '' : 's'} in a row`}
        icon={FlameIcon}
        tone="gold"
      />
    </div>
  );
}
