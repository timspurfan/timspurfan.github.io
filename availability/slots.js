export const zone = 'America/New_York';
export const user = 'andrew-smith-7lmbbm';
export const event = 'availability';
export const booking = `https://cal.com/${user}/${event}`;
const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'
});
export const dayNY = now => calendar.format(now);
export const iso = date => date.toISOString().slice(0, 10);
export const nextDay = date => iso(new Date(Date.parse(date) + 86400000));
export function horizon(now) {
  const start = dayNY(now);
  const [y,m,d] = start.split('-').map(Number);
  const last = new Date(Date.UTC(y+1, m, 0)).getUTCDate();
  const end = iso(new Date(Date.UTC(y+1, m-1, Math.min(d,last))));
  return {start, end};
}

// Only retain open dates and the first public start time for Cal.com deep links.
export async function slotsFor({start,end}, request = fetch) {
  const q = new URLSearchParams({username:user, eventTypeSlug:event, start,
    end:nextDay(end), timeZone:zone});
  const res = await request('https://api.cal.com/v2/slots?' + q, {
    headers:{'cal-api-version':'2024-09-04'}, cache:'no-store', signal:AbortSignal.timeout(20000)
  });
  if (!res.ok) throw Error('Calendar unavailable');
  const {status,data} = await res.json();
  if (status !== 'success' || !data || typeof data !== 'object' || Array.isArray(data))
    throw Error('Invalid calendar');
  const dates = new Map();
  for (const day of Object.keys(data).sort()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(data[day])) throw Error('Invalid dates');
    if (day < start || day > end || !data[day].length) continue;
    const slot = data[day][0]?.start;
    if (typeof slot !== 'string' || dayNY(new Date(slot)) !== day) throw Error('Invalid start');
    dates.set(day, new Date(slot).toISOString());
  }
  return dates;
}
