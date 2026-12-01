import { currentMonth, monthLabel, shiftMonth } from "../lib/format";
import { Icon } from "./Icon";

interface MonthSwitcherProps {
  month: string;
  onChange: (month: string) => void;
}

export function MonthSwitcher({ month, onChange }: MonthSwitcherProps) {
  return (
    <div className="month-switcher" aria-label="选择月份">
      <button
        type="button"
        className="icon-button icon-button--soft"
        onClick={() => onChange(shiftMonth(month, -1))}
        aria-label="上个月"
      >
        <Icon name="chevron-left" size={18} />
      </button>
      <button
        type="button"
        className="month-label"
        onClick={() => onChange(currentMonth())}
        title="回到本月"
      >
        {monthLabel(month)}
      </button>
      <button
        type="button"
        className="icon-button icon-button--soft"
        onClick={() => onChange(shiftMonth(month, 1))}
        aria-label="下个月"
      >
        <Icon name="chevron-right" size={18} />
      </button>
    </div>
  );
}
