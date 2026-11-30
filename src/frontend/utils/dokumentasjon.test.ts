import { Dokumentasjonsbehov } from '@common/typer/kontrakt/dokumentasjon';
import type { IDokumentasjon } from '@typer/dokumentasjon';
import { lagTekstProxy } from '@utils/testing';

import {
    erDokumentasjonRelevant,
    fjernUkjenteDokumentasjonsbehov,
    genererInitiellDokumentasjon,
    ingenVedleggTekstTilPdf,
} from './dokumentasjon';

describe('fjernUkjenteDokumentasjonsbehov', () => {
    it('fjerner dokumentasjonsbehov som ikke finnes i Dokumentasjonsbehov og beholder de kjente', () => {
        const avtaleDeltBosted = genererInitiellDokumentasjon(Dokumentasjonsbehov.AVTALE_DELT_BOSTED);
        const utgåttAnnenDokumentasjon: IDokumentasjon = {
            ...genererInitiellDokumentasjon('ANNEN_DOKUMENTASJON' as Dokumentasjonsbehov),
            gjelderForSøker: true,
            opplastedeVedlegg: [{ dokumentId: 'dokument-id', navn: 'utgatt.pdf', størrelse: 1, tidspunkt: '' }],
        };
        const annetUkjentBehov = genererInitiellDokumentasjon('ET_FJERNET_BEHOV' as Dokumentasjonsbehov);

        const resultat = fjernUkjenteDokumentasjonsbehov([
            avtaleDeltBosted,
            utgåttAnnenDokumentasjon,
            annetUkjentBehov,
        ]);

        expect(resultat).toEqual([avtaleDeltBosted]);
    });
});

describe('erDokumentasjonRelevant', () => {
    it('regner dokumentasjon som gjelder søker som relevant', () => {
        const dokumentasjon: IDokumentasjon = {
            ...genererInitiellDokumentasjon(Dokumentasjonsbehov.AVTALE_DELT_BOSTED),
            gjelderForSøker: true,
        };

        const resultat = erDokumentasjonRelevant(dokumentasjon);

        expect(resultat).toBe(true);
    });

    it('regner dokumentasjon som gjelder et barn som relevant', () => {
        const dokumentasjon: IDokumentasjon = {
            ...genererInitiellDokumentasjon(Dokumentasjonsbehov.AVTALE_DELT_BOSTED),
            gjelderForBarnId: ['barn-1'],
        };

        const resultat = erDokumentasjonRelevant(dokumentasjon);

        expect(resultat).toBe(true);
    });

    it.each([Dokumentasjonsbehov.AVTALE_DELT_BOSTED, 'ANNEN_DOKUMENTASJON' as Dokumentasjonsbehov])(
        'regner ikke %s med vedlegg som relevant når den verken gjelder søker eller barn',
        dokumentasjonsbehov => {
            const dokumentasjon: IDokumentasjon = {
                ...genererInitiellDokumentasjon(dokumentasjonsbehov),
                opplastedeVedlegg: [{ dokumentId: 'dokument-id', navn: 'vedlegg.pdf', størrelse: 1, tidspunkt: '' }],
            };

            const resultat = erDokumentasjonRelevant(dokumentasjon);

            expect(resultat).toBe(false);
        }
    );
});

describe('ingenVedleggTekstTilPdf', () => {
    it('gir teksten for ingen vedlegg når den finnes i Sanity', () => {
        const tekster = lagTekstProxy();

        const resultat = ingenVedleggTekstTilPdf(tekster);

        expect(resultat).toEqual([tekster.DOKUMENTASJON.ingenVedlegg]);
    });

    it('gir ingen tekst når teksten mangler i Sanity', () => {
        const tekster = lagTekstProxy({ 'DOKUMENTASJON.ingenVedlegg': undefined });

        const resultat = ingenVedleggTekstTilPdf(tekster);

        expect(resultat).toEqual([]);
    });
});
