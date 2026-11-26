import { readFileSync } from 'node:fs';

import { HttpResponse, http } from 'msw';

import type { SanityDokument } from '../src/frontend/typer/sanity/sanity';

/**
 * Øyeblikksbilde av tekstene i Sanity, slik at testene bruker ekte tekster uten å være avhengige av Sanity.
 * Oppdateres med `pnpm hent-sanity-dokumenter`.
 */
const dokumenter: SanityDokument[] = JSON.parse(
    readFileSync(new URL('./testdata/sanity-dokumenter.json', import.meta.url), 'utf-8')
);

const SANITY_URL = 'https://by26nl8j.apicdn.sanity.io/:apiVersjon/data/query/:dataset';

export const sanityHandler = http.get(SANITY_URL, () => HttpResponse.json({ result: dokumenter }));

/**
 * Svarer med en endret kopi av øyeblikksbildet, for tester av hva søkeren ser når en tekst i Sanity er feil.
 * Bruk med `apiMock.use(...)` før siden lastes.
 */
export const sanityHandlerMed = (endre: (dokumenter: SanityDokument[]) => SanityDokument[]) =>
    http.get(SANITY_URL, () => HttpResponse.json({ result: endre(structuredClone(dokumenter)) }));
