// Središnja karta slika: ovdje se svako mjesto za sliku (slot) veže uz datoteku i omjer stranica.
// Zamjena placeholdera pravom fotografijom: zamijenite datoteku (isti naziv) ili promijenite jedan import ispod.
// Omjer (`ratio`) se postavlja CSS-om (aspect-ratio + object-fit: cover), pa fotografija bilo koje veličine ne lomi raspored.
import logo from './placeholders/logo.svg';
import hero from './placeholders/hero.svg';
import meda from './placeholders/meda.svg';
import owner from './placeholders/owner.svg';
import serviceMeetGreet from './placeholders/service-meetgreet.svg';
import serviceWalk from './placeholders/service-gassi.svg';
import serviceDayCare from './placeholders/service-tagesbetreuung.svg';
import serviceOvernight from './placeholders/service-uebernachtung.svg';
import serviceHomeVisit from './placeholders/service-hausbesuch.svg';
import serviceVet from './placeholders/service-tierarzt.svg';
import emptyDogs from './placeholders/empty-dogs.svg';
import emptyInquiries from './placeholders/empty-inquiries.svg';

// width/height su prirodne dimenzije (sprječavaju skakanje rasporeda); alt dolazi iz i18n (de.images[alt]).
export const slots = {
  logo: { src: logo, width: 64, height: 64, ratio: '1 / 1', alt: 'logo' },
  hero: { src: hero, width: 1200, height: 900, ratio: '4 / 3', alt: 'hero' },
  meda: { src: meda, width: 800, height: 800, ratio: '1 / 1', alt: 'meda' },
  owner: { src: owner, width: 800, height: 800, ratio: '1 / 1', alt: 'owner' },
  'service-MEET_AND_GREET': { src: serviceMeetGreet, width: 900, height: 600, ratio: '3 / 2', alt: '' },
  'service-WALK': { src: serviceWalk, width: 900, height: 600, ratio: '3 / 2', alt: '' },
  'service-DAY_CARE': { src: serviceDayCare, width: 900, height: 600, ratio: '3 / 2', alt: '' },
  'service-OVERNIGHT': { src: serviceOvernight, width: 900, height: 600, ratio: '3 / 2', alt: '' },
  'service-HOME_VISIT': { src: serviceHomeVisit, width: 900, height: 600, ratio: '3 / 2', alt: '' },
  'service-VET_VISIT': { src: serviceVet, width: 900, height: 600, ratio: '3 / 2', alt: '' },
  'empty-dogs': { src: emptyDogs, width: 600, height: 400, ratio: '3 / 2', alt: '' },
  'empty-inquiries': { src: emptyInquiries, width: 600, height: 400, ratio: '3 / 2', alt: '' },
};

/** Slot slike za uslugu prema ACF ključu (npr. WALK); nepoznat ključ vraća null. */
export const serviceSlot = (key) => (slots[`service-${key}`] ? `service-${key}` : null);
