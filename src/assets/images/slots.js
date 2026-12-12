// Središnja karta slika: ovdje se svako mjesto za sliku (slot) veže uz datoteku i omjer stranica.
// Zamjena placeholdera pravom fotografijom: zamijenite datoteku (isti naziv) ili promijenite jedan import ispod.
// Omjer (`ratio`) se postavlja CSS-om (aspect-ratio + object-fit: cover), pa fotografija bilo koje veličine ne lomi raspored.
import logo from './placeholders/logo.svg';
import hero from './meda/IMG_20210131_140201.jpg';
import meda from './meda/2735f677-c181-4e1e-a5d7-4eae31d78b27.jpg';
import owner from './placeholders/owner.svg';
import serviceMeetGreet from './meda/IMG_20200713_170127.jpg';
import serviceWalk from './meda/IMG_4133.jpg';
import serviceDayCare from './meda/IMG_3778.jpg';
import serviceOvernight from './meda/1000002366.jpg';
import serviceHomeVisit from './meda/IMG-20200911-WA0005.jpg';
import serviceVet from './meda/IMG-20201019-WA0016.jpg';
import emptyDogs from './meda/IMG_3634.jpg';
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
