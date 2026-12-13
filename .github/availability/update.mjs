import {writeFileSync, existsSync, readFileSync} from 'node:fs';
import {horizon, slotsFor, zone} from '../../availability/slots.js';

const now = new Date();
const window = horizon(now);
const dates = await slotsFor(window);
const path = 'availability.json';
const feed = {
  timezone:zone, type:'evening', confirmation_required:true,
  start_date:window.start, end_date:window.end,
  available_dates:[...dates.keys()]
};
const previous = existsSync(path) && JSON.parse(readFileSync(path, 'utf8'));
if (previous) {
  const {generated_at, ...old} = previous;
  if (JSON.stringify(old) === JSON.stringify(feed)) process.exit(0);
}
writeFileSync(path, JSON.stringify({generated_at:now.toISOString(), ...feed}, null, 2)+'\n');
