import miljø from '@common/miljø';
import { Dokumentasjonsbehov } from '@common/typer/kontrakt/dokumentasjon';
import { ESivilstand } from '@common/typer/kontrakt/generelle';
import { LocaleType } from '@common/typer/locale';
import { OmBarnaDineSpørsmålId } from '@components/SøknadsSteg/OmBarnaDine/spørsmål';
import { ESvar } from '@navikt/familie-form-elements';
import { act, type RenderHookResult, renderHook, waitFor } from '@testing-library/react';
import type { IDokumentasjon } from '@typer/dokumentasjon';
import type { IMellomlagretKontantstøtte } from '@typer/mellomlager';
import { type ISøknad, initialStateSøknad } from '@typer/søknad';
import { TestProvidere } from '@utils/testing';
import { HttpResponse, http } from 'msw';

import { server } from '../../../mocks/node';
import { urlMedBasePath } from '../../../mocks/utils';
import { useAppContext } from './AppContext';

const søknadEtterRespons: ISøknad = {
    ...initialStateSøknad,
    søker: {
        ...initialStateSøknad.søker,
        ident: '12345678910',
        navn: 'Navn navnesen',
        barn: [],
        statsborgerskap: [{ landkode: 'DZA' }],
        adresse: { adressenavn: 'Heiveien 32' },
        sivilstand: { type: ESivilstand.UGIFT },
    },
};

describe('AppContext', () => {
    let hookResult: RenderHookResult<ReturnType<typeof useAppContext>, unknown>;

    beforeEach(() => {
        hookResult = renderHook(() => useAppContext(), {
            wrapper: TestProvidere,
        });
    });

    describe('erStegUtfyltFraFør', () => {
        test('Skal returnere true dersom siste utfylte steg er det samme som nåværende steg', async () => {
            const nåværendeStegIndex = 2;
            const { settSisteUtfylteStegIndex } = hookResult.result.current;
            await act(() => settSisteUtfylteStegIndex(2));
            expect(hookResult.result.current.erStegUtfyltFrafør(nåværendeStegIndex)).toEqual(true);
        });

        test('Skal returnere true dersom siste utfylte steg er etter nåværende steg', async () => {
            const nåværendeStegIndex = 2;
            const { settSisteUtfylteStegIndex } = hookResult.result.current;
            await act(() => settSisteUtfylteStegIndex(3));
            expect(hookResult.result.current.erStegUtfyltFrafør(nåværendeStegIndex)).toEqual(true);
        });

        test('Skal returnere false dersom siste utfylte steg er før nåværende steg', async () => {
            const nåværendeStegIndex = 2;
            const { settSisteUtfylteStegIndex } = hookResult.result.current;
            await act(() => settSisteUtfylteStegIndex(1));
            expect(hookResult.result.current.erStegUtfyltFrafør(nåværendeStegIndex)).toEqual(false);
        });
    });

    describe('nullstillSøknadsObject', () => {
        test('Skal nullstille søknadsobjekt bortsett fra person hentet fra backend og søknadstype', async () => {
            const søknadHalvveisUtfylt: ISøknad = {
                ...søknadEtterRespons,
                erNoenAvBarnaFosterbarn: {
                    id: OmBarnaDineSpørsmålId.erNoenAvBarnaFosterbarn,
                    svar: ESvar.JA,
                },
                oppholderBarnSegIInstitusjon: {
                    id: OmBarnaDineSpørsmålId.oppholderBarnSegIInstitusjon,
                    svar: ESvar.JA,
                },
                erBarnAdoptert: {
                    id: OmBarnaDineSpørsmålId.erBarnAdoptert,
                    svar: ESvar.JA,
                },
            };

            await act(() => hookResult.result.current.settSøknad(søknadHalvveisUtfylt));
            expect(hookResult.result.current.søknad).toEqual(søknadHalvveisUtfylt);
            act(() => hookResult.result.current.nullstillSøknadsobjekt());
            expect(hookResult.result.current.søknad).toEqual(søknadEtterRespons);
        });
    });

    describe('avbrytOgSlettSøknad', () => {
        test('Ved avbryt skal sisteUtfylteStegIndex settes til -1', async () => {
            hookResult.result.current.sisteUtfylteStegIndex = 3;
            act(() => hookResult.result.current.avbrytOgSlettSøknad());
            expect(hookResult.result.current.sisteUtfylteStegIndex).toEqual(-1);
        });
    });

    describe('brukMellomlagretVerdi', () => {
        test('Skal fjerne ANNEN_DOKUMENTASJON fra en eldre mellomlagret søknad og beholde kjente dokumentasjonsbehov', async () => {
            // En kjent post med innhold, så testen skiller filtrering fra nullstilling av dokumentasjonen.
            const kjentDokumentasjon: IDokumentasjon[] = initialStateSøknad.dokumentasjon.map(dok =>
                dok.dokumentasjonsbehov === Dokumentasjonsbehov.AVTALE_DELT_BOSTED
                    ? {
                          ...dok,
                          gjelderForBarnId: ['barn-1'],
                          harSendtInn: false,
                          opplastedeVedlegg: [
                              {
                                  dokumentId: 'dokument-id',
                                  navn: 'avtale.pdf',
                                  størrelse: 1,
                                  tidspunkt: '2026-01-15T12:00:00.000Z',
                              },
                          ],
                      }
                    : dok
            );
            const utgåttAnnenDokumentasjon: IDokumentasjon = {
                dokumentasjonsbehov: 'ANNEN_DOKUMENTASJON' as Dokumentasjonsbehov,
                gjelderForBarnId: [],
                gjelderForSøker: false,
                harSendtInn: false,
                opplastedeVedlegg: [
                    {
                        dokumentId: 'utgatt-dokument-id',
                        navn: 'utgatt.pdf',
                        størrelse: 1,
                        tidspunkt: '2026-01-13T12:00:00.000Z',
                    },
                ],
            };
            const mellomlagret: IMellomlagretKontantstøtte = {
                søknad: { ...initialStateSøknad, dokumentasjon: [...kjentDokumentasjon, utgåttAnnenDokumentasjon] },
                sisteUtfylteStegIndex: 2,
                sistePåbegynteStegIndex: 2,
                modellVersjon: miljø().modellVersjon,
                locale: LocaleType.nb,
                datoSistLagret: '2026-01-15T12:00:00.000Z',
            };
            server.use(
                http.get(urlMedBasePath('dokument/soknad/kontantstotte'), () => HttpResponse.json(mellomlagret))
            );
            const { result } = renderHook(() => useAppContext(), { wrapper: TestProvidere });
            await waitFor(() => expect(result.current.mellomlagretVerdi).toBeDefined());

            act(() => result.current.brukMellomlagretVerdi());

            expect(result.current.søknad.dokumentasjon).toEqual(kjentDokumentasjon);
        });
    });
});
