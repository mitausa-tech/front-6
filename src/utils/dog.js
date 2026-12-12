import { de } from '../i18n/de-AT.js';
import { ageFromBirthYear } from './format.js';

/** "7 Jahre" aus godine rođenja (tekst prazan ako godina nije upisana ili je neispravna). */
export function dogAgeLabel(birthYear, now = new Date()) {
  const years = ageFromBirthYear(birthYear, now);
  return years === null || years < 0 ? '' : de.dogs.age(years);
}

/** Status upoznavanja psa: 'yes' (obavljeno i odobreno), 'no' (ne slaže se s Medom) ili 'pending'. */
export function meetStatus(dog) {
  if (dog.compatibleWithMeda === 'no') return 'no';
  return dog.meetAndGreetDone && dog.compatibleWithMeda === 'yes' ? 'yes' : 'pending';
}
