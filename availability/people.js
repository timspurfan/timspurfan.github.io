// All dates are candidates. Never fall back from an unavailable person to another.
export function suggestions(feed, period, now = new Date()) {
  const age = now.getTime() - Date.parse(feed?.as_of);
  if (!(age >= -300000 && age <= 48*3600000) ||
      feed.timezone !== 'America/New_York' || feed.confirmation_required !== true ||
      !Array.isArray(feed.possible_dates)) throw Error('Missing or stale dates');
  const hour = Number(new Intl.DateTimeFormat('en-US', {
    timeZone:'America/New_York',hourCycle:'h23',hour:'2-digit'
  }).format(now));
  const dates = new Map();
  for (const date of feed.possible_dates) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        new Date(date).toISOString().slice(0,10)!==date) throw Error('Invalid date');
    if (date < period.start || date > period.end || (date===period.start && hour>=18)) continue;
    dates.set(date,null);
  }
  return dates;
}

export function available(who, andy, tiff) {
  if (who === 'andy') return andy;
  if (who === 'tiff') return tiff;
  if (who === 'both' && andy && tiff) return new Map([...andy].filter(([d])=>tiff.has(d)));
  return null;
}
