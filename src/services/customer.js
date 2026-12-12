import { wpRequest } from './api';
import { WP_CUSTOM_URL } from './wordpress';

const post = (path, body, auth = false) => wpRequest(`${WP_CUSTOM_URL}${path}`, { method: 'POST', body, auth });

export const register = (data) => post('/register', data);
export const forgotPassword = (email) => post('/forgot-password', { email });
export const resetPassword = (token, password) => post('/reset-password', { token, password });
export const resendVerification = () => post('/resend-verification', {}, true);

// Token iz e-maila je jednokratan. StrictMode (samo u razvoju) pokreće efekt dvaput:
// isti poziv se zato dijeli po tokenu, da drugi poziv ne potroši token i ne prikaže lažnu grešku.
const verifyCalls = new Map();
export function verifyEmail(token) {
  if (!verifyCalls.has(token)) verifyCalls.set(token, post('/verify-email', { token }));
  return verifyCalls.get(token);
}

export const getDogs = () => wpRequest(`${WP_CUSTOM_URL}/my/dogs`);
export const createDog = (dog) => post('/my/dogs', dog, true);
export const updateDog = (id, dog) => wpRequest(`${WP_CUSTOM_URL}/my/dogs/${id}`, { method: 'PUT', body: dog });

export const getInquiries = () => wpRequest(`${WP_CUSTOM_URL}/my/inquiries`);
export const createInquiry = (data) => post('/my/inquiries', data, true);
/** `expectedFeeCents` je iznos koji je kupac vidio; ako je u međuvremenu viši, poslužitelj odbija (cancel_fee_changed). */
export const cancelInquiry = (id, expectedFeeCents = 0) => post(`/my/inquiries/${id}/cancel`, { expectedFeeCents }, true);
