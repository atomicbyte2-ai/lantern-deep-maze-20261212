// runTimer.js — a run that is timed and counted: mm:ss.t formatting everywhere.
export function formatRunTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const whole = Math.floor(s % 60);
  const tenth = Math.floor((s * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenth}`;
}
export function formatCountdown(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
export function gradeForRun(time, par, relicsGot, relicsTotal, wrongTurns) {
  let score = 100;
  score -= Math.max(0, (time - par) / par) * 55;
  score += relicsTotal ? (relicsGot / relicsTotal) * 18 : 0;
  score -= wrongTurns * 3;
  if (score >= 96) return 'S';
  if (score >= 82) return 'A';
  if (score >= 66) return 'B';
  if (score >= 50) return 'C';
  return 'D';
}
