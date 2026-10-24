// Seconds until the next midnight in India (IST = UTC+5:30, no DST).
export function secondsToIstMidnight(nowMs = Date.now()) {
  const day = 86400;
  const into = Math.floor((nowMs + 19800000) / 1000) % day;
  return day - into;
}
