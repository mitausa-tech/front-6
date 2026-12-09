// Jedinični testovi čistih pomoćnih funkcija (bez preglednika i bez WordPressa): node tests/test-utils.mjs
import { estimatePriceCents } from '../src/utils/estimate.js';
import { upcomingAppointments } from '../src/utils/appointments.js';
import { dogAgeLabel, meetStatus } from '../src/utils/dog.js';
import { ageFromBirthYear, parsePriceToCents, parseWpDate, priceToInput, toIsoDate } from '../src/utils/format.js';

let fails = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) fails += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  očekivano ${JSON.stringify(expected)}, dobiveno ${JSON.stringify(actual)}`}`);
}

console.log('=== cijena iz obrasca (de-AT) ===');
for (const [input, cents] of [
  ['18', 1800], ['18,00', 1800], ['18,5', 1850], ['18.50', 1850], ['1.800,00', 180000], ['1.800', 180000], ['1800,00', 180000],
  ['€ 18,00', 1800], [' 45 ', 4500], ['0', 0], ['0,00', 0], ['1.234.567,00', null],
  ['', null], ['abc', null], ['-5', null], ['18,555', null], ['1,800.00', null], ['1.80', 180], ['10.000,00', 1000000], ['10.001,00', null],
]) {
  check(`parsePriceToCents(${JSON.stringify(input)})`, parsePriceToCents(input), cents);
}
check('priceToInput(180000)', priceToInput(180000), '1800,00');
check('priceToInput(1850)', priceToInput(1850), '18,50');

console.log('=== datumi ===');
check('toIsoDate("20270320")', toIsoDate('20270320'), '2027-03-20');
check('toIsoDate("2027-03-20")', toIsoDate('2027-03-20'), '2027-03-20');
check('toIsoDate("2027-03-20 10:00:00")', toIsoDate('2027-03-20 10:00:00'), '2027-03-20');
check('toIsoDate("2027-03-20T10:00")', toIsoDate('2027-03-20T10:00'), '2027-03-20');
check('toIsoDate("")', toIsoDate(''), '');
check('toIsoDate(null)', toIsoDate(null), '');
check('parseWpDate("20270320") = 20.3.2027', parseWpDate('20270320')?.getDate(), 20);
check('parseWpDate("2027-03-20 10:30") = 10:30', [parseWpDate('2027-03-20 10:30').getHours(), parseWpDate('2027-03-20 10:30').getMinutes()], [10, 30]);

console.log('=== procjena cijene ===');
const walk = { priceCents: 1800, unit: 'stunde' };
check('Gassi, 1 sat', estimatePriceCents(walk, '2027-04-01T10:00', '2027-04-01T11:00'), 1800);
check('Gassi, 90 min -> 2 sata', estimatePriceCents(walk, '2027-04-01T10:00', '2027-04-01T11:30'), 3600);
check('Gassi bez kraja -> 1 sat', estimatePriceCents(walk, '2027-04-01T10:00', ''), 1800);
check('Tagesbetreuung, 3 dana', estimatePriceCents({ priceCents: 3500, unit: 'tag' }, '2027-04-01T08:00', '2027-04-03T18:00'), 10500);
check('Tagesbetreuung bez kraja -> 1 dan', estimatePriceCents({ priceCents: 3500, unit: 'tag' }, '2027-04-01T08:00', ''), 3500);
check('Übernachtung, 3 noći (1.-4.)', estimatePriceCents({ priceCents: 4500, unit: 'nacht' }, '2027-04-01T18:00', '2027-04-04T10:00'), 13500);
check('Übernachtung, isti dan -> najmanje 1 noć', estimatePriceCents({ priceCents: 4500, unit: 'nacht' }, '2027-04-01T18:00', '2027-04-01T22:00'), 4500);
check('Hausbesuch, 2 dana', estimatePriceCents({ priceCents: 2000, unit: 'besuch' }, '2027-04-01T09:00', '2027-04-02T09:00'), 4000);
check('prijelaz na ljetno računanje vremena (28.-31.3.2027): 4 dana', estimatePriceCents({ priceCents: 3500, unit: 'tag' }, '2027-03-28T08:00', '2027-03-31T18:00'), 14000);
check('besplatna usluga -> null', estimatePriceCents({ priceCents: 0, unit: 'termin' }, '2027-04-01T10:00', ''), null);
check('bez početka -> null', estimatePriceCents(walk, '', ''), null);
check('kraj prije početka -> null', estimatePriceCents(walk, '2027-04-02T10:00', '2027-04-01T10:00'), null);
check('nepoznata jedinica -> null', estimatePriceCents({ priceCents: 1000, unit: 'woche' }, '2027-04-01T10:00', ''), null);

console.log('=== psi ===');
const now = new Date(2026, 11, 9);
check('ageFromBirthYear(2019)', ageFromBirthYear(2019, now), 7);
check('ageFromBirthYear(null)', ageFromBirthYear(null, now), null);
check('dogAgeLabel(2019)', dogAgeLabel(2019, now), '7 Jahre');
check('dogAgeLabel(2025)', dogAgeLabel(2025, now), '1 Jahr');
check('dogAgeLabel(2026)', dogAgeLabel(2026, now), 'unter 1 Jahr');
check('dogAgeLabel(2030) (budućnost) -> prazno', dogAgeLabel(2030, now), '');
check('dogAgeLabel("")', dogAgeLabel('', now), '');
check('meetStatus: odobren', meetStatus({ meetAndGreetDone: true, compatibleWithMeda: 'yes' }), 'yes');
check('meetStatus: ne slaže se', meetStatus({ meetAndGreetDone: true, compatibleWithMeda: 'no' }), 'no');
check('meetStatus: ocjena "no" ostaje i bez kvačice', meetStatus({ meetAndGreetDone: false, compatibleWithMeda: 'no' }), 'no');
check('meetStatus: poništen', meetStatus({ meetAndGreetDone: false, compatibleWithMeda: 'pending' }), 'pending');

console.log('=== nadolazeći termini ===');
const q = (id, status, startAt, endAt) => ({ id, status, startAt, endAt });
const list = [
  q(1, 'bestaetigt', '2027-05-02 10:00:00', '2027-05-02 11:00:00'),
  q(2, 'neu', '2027-04-01 10:00:00', '2027-04-01 11:00:00'),
  q(3, 'bestaetigt', '2027-04-01 10:00:00', '2027-04-01 11:00:00'),
  q(4, 'bestaetigt', '2020-01-01 10:00:00', '2020-01-01 11:00:00'),
  q(5, 'storniert', '2027-04-15 10:00:00', ''),
  q(6, 'bestaetigt', '2026-12-08 10:00:00', '2026-12-12 10:00:00'),
];
check('samo potvrđeni, još nezavršeni, po početku', upcomingAppointments(list, now).map((x) => x.id), [6, 3, 1]);

console.log(`=== UTIL TESTOVI: neuspjeha ${fails} ===`);
process.exit(fails ? 1 : 0);
