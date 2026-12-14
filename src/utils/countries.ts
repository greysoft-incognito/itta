import { allCountries, countryNames } from 'country-region-data';

export const DEFAULT_COUNTRY = 'Nigeria';
export const countries: readonly string[] = countryNames;

export function regionsFor(country: string): string[] {
  return allCountries.find(([name]) => name === country)?.[2].map(([name]) => name) ?? [];
}
