import { SIGN_IN_COUNTRIES, type Country } from '@harusi/schemas/country';
import { parsePhone } from './country';
import type { PhoneSignInError } from './firebase-phone';

export type CountryHint =
  /** Suggest trying another sign-in country without ever changing the user's selected country. */
  { kind: 'suggest'; country: Country };

/**
 * After a failed "Send code": does the typed number also fit another sign-in country?
 * Never mutates the selected country — only returns a suggestion so shared/new prefixes in Tanzania
 * (e.g. +255 797…) or other countries are never forced onto Kenya.
 */
export function countryHintFor(
  reason: PhoneSignInError,
  phone: string,
  country: Country | 'OTHER',
): CountryHint | undefined {
  if (reason !== 'undeliverable' && reason !== 'blocked') return undefined;
  if (country === 'OTHER' || phone.trim().startsWith('+')) return undefined;
  const other = SIGN_IN_COUNTRIES.find(
    (c) => c !== country && parsePhone(phone, c, SIGN_IN_COUNTRIES).ok,
  );
  if (!other) return undefined;
  return { kind: 'suggest', country: other };
}
