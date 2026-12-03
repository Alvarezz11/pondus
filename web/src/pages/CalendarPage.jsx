import { useState } from 'react';
import { useApi, useStore } from '../store.jsx';
import { ChevronLeft, ChevronRight } from '../components/Icons.jsx';
import DaySheet from '../components/DaySheet.jsx';
import { t, tp } from '../i18n.js';
import { cap, DOW_SHORT, fmtDateLong, groupColor, monthGrid, MONTHS, parseDate, todayStr } from '../utils.js';

export default function CalendarPage() {
  const { groupById } = useStore();
  const today = todayStr();
  const now = parseDate(today);
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [day, setDay] = useState(null);

  const weeks = monthGrid(ym.y, ym.m);
  const from = weeks[0][0], to = weeks[weeks.length - 1][6];
  const { data } = useApi(`/workouts?from=${from}&to=${to}`);
  const byDate = new Map((data?.workouts ?? []).map((w) => [w.date, w]));
  const monthKey = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`;
  const monthWorkouts = (data?.workouts ?? []).filter((w) => w.date.startsWith(monthKey));

  const move = (d) => setYm(({ y, m }) => { const nd = new Date(y, m + d, 1); return { y: nd.getFullYear(), m: nd.getMonth() }; });
  const isCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const n = monthWorkouts.length;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="kicker">{n === 0 ? t('Sin entrenos') : tp(n, '1 entreno', '{n} entrenos')} · {ym.y}</div>
          <h1 className="title">{cap(MONTHS[ym.m])}</h1>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {!isCurrent && <button className="btn sm" onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}>{t('Hoy')}</button>}
          <button className="icon-btn" onClick={() => move(-1)} aria-label={t('Mes anterior')}><ChevronLeft /></button>
          <button className="icon-btn" onClick={() => move(1)} aria-label={t('Mes siguiente')}><ChevronRight /></button>
        </div>
      </div>

      <div className="cols main-side">
        <div className="card">
          <div className="cal-head">{DOW_SHORT.map((d) => <span key={d}>{d}</span>)}</div>
          <div className="cal">
            {weeks.flat().map((d) => {
              const w = byDate.get(d);
              const out = parseDate(d).getMonth() !== ym.m;
              const cls = [out && 'out', w && 'on', d === today && 'today', d > today && 'future'].filter(Boolean).join(' ');
              return (
                <button key={d} className={cls} onClick={() => setDay(d)} aria-label={fmtDateLong(d)}>
                  {parseDate(d).getDate()}
                  <span className="dots">
                    {w && w.group_ids.slice(0, 3).map((gid) => <i key={gid} style={{ background: groupColor(groupById.get(gid)) }} />)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="section">
          <div className="h2" style={{ margin: '0 2px 10px' }}>{t('Entrenos del mes')}</div>
          {n === 0 ? (
            <div className="card empty">{t('Toca un día para marcarlo.')}</div>
          ) : (
            <div className="list">
              {[...monthWorkouts].reverse().map((w) => (
                <button key={w.date} className="item" onClick={() => setDay(w.date)}>
                  <div className="center" style={{ width: 34 }}>
                    <div className="num accent" style={{ fontSize: 24, fontWeight: 800, lineHeight: 1 }}>{parseDate(w.date).getDate()}</div>
                    <div className="dim" style={{ fontSize: 11, fontWeight: 600 }}>{DOW_SHORT[(parseDate(w.date).getDay() + 6) % 7]}</div>
                  </div>
                  <div className="grow">
                    <div className="t ellipsis">{w.group_ids.length ? w.group_ids.map((gid) => groupById.get(gid)?.name).filter(Boolean).join(' · ') : t('Entreno')}</div>
                    <div className="s ellipsis">
                      {[w.duration_min ? `${w.duration_min} min` : null, w.set_count ? tp(w.set_count, '1 serie', '{n} series') : null, w.notes || null].filter(Boolean).join(' · ') || ' '}
                    </div>
                  </div>
                  <span className="row" style={{ gap: 3 }}>
                    {w.group_ids.slice(0, 3).map((gid) => <span key={gid} className="dot" style={{ background: groupColor(groupById.get(gid)) }} />)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <DaySheet open={!!day} date={day} onClose={() => setDay(null)} />
    </div>
  );
}
