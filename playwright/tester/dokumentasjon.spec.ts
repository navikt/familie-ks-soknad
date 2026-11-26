import type { Page, Request } from '@playwright/test';
import { HttpResponse, http } from 'msw';

import { BASE_PATH } from '../../src/common/miljø';
import { Dokumentasjonsbehov } from '../../src/common/typer/kontrakt/dokumentasjon';
import type { ISøknadKontrakt } from '../../src/common/typer/kontrakt/søknadKontrakt';
import type { IDokumentasjon, IVedlegg } from '../../src/frontend/typer/dokumentasjon';
import type { IMellomlagretKontantstøtte } from '../../src/frontend/typer/mellomlager';
import { expect, test } from '../fixtures';
import type { Mellomlager } from '../mellomlager';
import {
    erInnsending,
    fyllUtOmBarnet,
    gåTilNesteSteg,
    gåTilSteg,
    lastOppFil,
    MELLOMLAGRING_URL,
    PDF,
    Steg,
    svar,
    VEDLEGG_URL,
} from '../søknad';

const AVTALE_DELT_BOSTED = Dokumentasjonsbehov.AVTALE_DELT_BOSTED;
const FØRTISEKS_TIMER_MS = 46 * 60 * 60 * 1000;
const TIDSPUNKT_FOR_MONTERING = new Date('2026-01-15T12:00:00.000Z');
const OPPSUMMERING_STEGINDEKS = 6;
// ANNEN_DOKUMENTASJON er fjernet fra Dokumentasjonsbehov, men kan fortsatt ligge i eldre mellomlagrede søknader.
const UTGÅTT_ANNEN_DOKUMENTASJON = 'ANNEN_DOKUMENTASJON' as Dokumentasjonsbehov;

function erMellomlagring(request: Request) {
    return request.method() === 'POST' && new URL(request.url()).pathname === MELLOMLAGRING_URL;
}

function hentDokumentasjon(mellomlager: Mellomlager, behov: Dokumentasjonsbehov): IDokumentasjon {
    const dokumentasjon = mellomlager.lagret()?.søknad.dokumentasjon.find(dok => dok.dokumentasjonsbehov === behov);
    if (!dokumentasjon) {
        throw new Error(`Fant ikke dokumentasjon for ${behov} i mellomlageret`);
    }
    return dokumentasjon;
}

function leggVedTestfiler(mellomlager: Mellomlager, seeds: { behov: Dokumentasjonsbehov; vedlegg: IVedlegg[] }[]) {
    const lagret = mellomlager.lagret();
    if (!lagret) {
        throw new Error('Kan ikke legge testvedlegg til en søknad som ikke er mellomlagret');
    }

    mellomlager.endre({
        søknad: {
            ...lagret.søknad,
            dokumentasjon: lagret.søknad.dokumentasjon.map(dokumentasjon => {
                const seed = seeds.find(({ behov }) => behov === dokumentasjon.dokumentasjonsbehov);
                return seed ? { ...dokumentasjon, opplastedeVedlegg: seed.vedlegg } : dokumentasjon;
            }),
        },
    });
}

function leggTilUtgåttAnnenDokumentasjon(mellomlager: Mellomlager, vedlegg: IVedlegg[]) {
    const lagret = mellomlager.lagret();
    if (!lagret) {
        throw new Error('Kan ikke legge testvedlegg til en søknad som ikke er mellomlagret');
    }

    const utgåttDokumentasjon: IDokumentasjon = {
        dokumentasjonsbehov: UTGÅTT_ANNEN_DOKUMENTASJON,
        gjelderForBarnId: [],
        gjelderForSøker: false,
        harSendtInn: false,
        opplastedeVedlegg: vedlegg,
    };

    mellomlager.endre({
        søknad: { ...lagret.søknad, dokumentasjon: [...lagret.søknad.dokumentasjon, utgåttDokumentasjon] },
    });
}

function lagTestvedlegg(dokumentId: string, navn: string, tidspunkt = new Date().toISOString()): IVedlegg {
    return { dokumentId, navn, størrelse: 128, tidspunkt };
}

async function gåTilDokumentasjon(page: Page, mellomlager: Mellomlager, medEtterspurtDokumentasjon = false) {
    if (medEtterspurtDokumentasjon) {
        await gåTilSteg(page, Steg.OmBarnet);
        await fyllUtOmBarnet(page);
        await svar(page, /^Bor du sammen med den andre forelderen/, 'Nei');
        await svar(page, /^Søker du om delt kontantstøtte/, 'Ja');
        await gåTilNesteSteg(page);
        await expect(page.getByRole('heading', { level: 2, name: Steg.Oppsummering, exact: true })).toBeVisible();
    } else {
        await gåTilSteg(page, Steg.Oppsummering);
    }

    const lagringsrespons = page.waitForResponse(respons => erMellomlagring(respons.request()));
    await gåTilNesteSteg(page);
    await expect(page.getByRole('heading', { level: 2, name: Steg.Dokumentasjon, exact: true })).toBeVisible();
    expect((await lagringsrespons).ok()).toBe(true);
    await expect.poll(() => mellomlager.lagret()?.sisteUtfylteStegIndex).toBe(OPPSUMMERING_STEGINDEKS);
    await expect.poll(() => mellomlager.lagret()?.sistePåbegynteStegIndex).toBe(OPPSUMMERING_STEGINDEKS);
}

async function gjenopptaDokumentasjon(page: Page) {
    await page.goto(BASE_PATH);
    await page.getByRole('button', { name: 'Fortsett på søknaden' }).click();
    await expect(page.getByRole('heading', { level: 2, name: Steg.Oppsummering, exact: true })).toBeVisible();
    await gåTilNesteSteg(page);
    await expect(page.getByRole('heading', { level: 2, name: Steg.Dokumentasjon, exact: true })).toBeVisible();
}

function hentKontraktdokumentasjon(søknad: ISøknadKontrakt, behov: Dokumentasjonsbehov) {
    const dokumentasjon = søknad.dokumentasjon.find(dok => dok.dokumentasjonsbehov === behov);
    if (!dokumentasjon) {
        throw new Error(`Fant ikke dokumentasjon for ${behov} i innsendingen`);
    }
    return dokumentasjon;
}

test.describe('Dokumentasjon', () => {
    test('ny søknad uten dokumentasjonskrav har ingen opplasting og sendes uten dokumentasjon', async ({
        page,
        mellomlager,
    }) => {
        await gåTilDokumentasjon(page, mellomlager);

        await expect(page.getByRole('heading', { name: 'Du trenger ikke å laste opp noen vedlegg' })).toBeVisible();
        await expect(page.locator('input[type="file"]')).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Slik tar du et godt bilde av et dokument' })).toBeHidden();

        const innsending = page.waitForRequest(erInnsending);
        await page.getByRole('button', { name: 'Send søknad' }).click();

        const søknad: ISøknadKontrakt = (await innsending).postDataJSON();
        expect(søknad.dokumentasjon).toEqual([]);
    });

    test('skal laste opp, sende inn og slette vedlegg for et faktisk dokumentasjonskrav', async ({
        page,
        mellomlager,
    }) => {
        await gåTilDokumentasjon(page, mellomlager, true);

        await lastOppFil(page, PDF);
        await expect(page.getByRole('heading', { name: 'Vedlegg (1)' })).toBeVisible();
        const innsending = page.waitForRequest(erInnsending);
        await page.getByRole('button', { name: 'Send søknad' }).click();

        const søknad: ISøknadKontrakt = (await innsending).postDataJSON();
        expect(hentKontraktdokumentasjon(søknad, AVTALE_DELT_BOSTED).opplastedeVedlegg).toEqual([
            expect.objectContaining({ navn: PDF.name, tittel: AVTALE_DELT_BOSTED }),
        ]);
    });

    test('skal kunne slette et vedlegg som er etterspurt', async ({ page, mellomlager }) => {
        await gåTilDokumentasjon(page, mellomlager, true);
        await lastOppFil(page, PDF);
        await expect(page.getByRole('heading', { name: 'Vedlegg (1)' })).toBeVisible();

        await page.getByRole('button', { name: 'Slett filen' }).click();

        await expect(page.getByRole('heading', { name: /^Vedlegg/ })).toBeHidden();
        await expect(page.getByText(PDF.name)).toBeHidden();
    });

    test('skal avvise filtyper som ikke støttes for etterspurt dokumentasjon', async ({ page, mellomlager }) => {
        await gåTilDokumentasjon(page, mellomlager, true);

        await lastOppFil(page, { name: 'notat.txt', mimeType: 'text/plain', buffer: Buffer.from('notat') });

        await expect(page.getByRole('heading', { name: 'Vedlegg med feil (1)' })).toBeVisible();
        await expect(page.getByText('Filformatet støttes ikke')).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Vedlegg (1)' })).toBeHidden();
    });

    test('skal vise feilmelding når opplasting av etterspurt dokumentasjon feiler', async ({
        page,
        apiMock,
        mellomlager,
    }) => {
        apiMock.use(http.post(VEDLEGG_URL, () => new HttpResponse(null, { status: 500 })));
        await gåTilDokumentasjon(page, mellomlager, true);

        await lastOppFil(page, PDF);

        await expect(page.getByRole('heading', { name: 'Vedlegg med feil (1)' })).toBeVisible();
        await expect(page.getByText('Filopplastingen mislyktes på grunn av en ukjent feil. Prøv igjen.')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Prøv å laste opp filen på nytt' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Vedlegg (1)' })).toBeHidden();
    });

    test('gjenopptatt søknad med utgått ANNEN_DOKUMENTASJON fjerner posten og sender bare etterspurt dokumentasjon', async ({
        page,
        mellomlager,
    }) => {
        await gåTilDokumentasjon(page, mellomlager, true);
        // Utløpt tidspunkt: uten filteret ville 46-timersryddingen listet fila i advarselen om utløpte vedlegg.
        const utgåttVedlegg = lagTestvedlegg(
            'syntetisk-annen',
            'utgatt-vedlegg.pdf',
            new Date(TIDSPUNKT_FOR_MONTERING.getTime() - FØRTISEKS_TIMER_MS - 1).toISOString()
        );
        leggTilUtgåttAnnenDokumentasjon(mellomlager, [utgåttVedlegg]);
        await page.clock.setFixedTime(TIDSPUNKT_FOR_MONTERING);

        const gjenopprettetSøknad = page.waitForResponse(
            respons => respons.request().method() === 'GET' && new URL(respons.url()).pathname === MELLOMLAGRING_URL
        );
        await gjenopptaDokumentasjon(page);
        const lagretVedGjenoppretting: IMellomlagretKontantstøtte = await (await gjenopprettetSøknad).json();
        expect(
            lagretVedGjenoppretting.søknad.dokumentasjon.some(
                dok => dok.dokumentasjonsbehov === UTGÅTT_ANNEN_DOKUMENTASJON
            )
        ).toBe(true);

        // Posten fantes i den mellomlagrede søknaden appen hentet, og skal være borte når appen har lagret på nytt.
        await expect
            .poll(() =>
                mellomlager
                    .lagret()
                    ?.søknad.dokumentasjon.some(dok => dok.dokumentasjonsbehov === UTGÅTT_ANNEN_DOKUMENTASJON)
            )
            .toBe(false);
        await expect(page.locator('input[type="file"]')).toHaveCount(1);
        await expect(page.getByText('Du må laste opp følgende filer på nytt:', { exact: true })).toHaveCount(0);

        const innsending = page.waitForRequest(erInnsending);
        await page.getByRole('button', { name: 'Send søknad' }).click();
        const søknad: ISøknadKontrakt = (await innsending).postDataJSON();
        expect(søknad.dokumentasjon.map(dok => dok.dokumentasjonsbehov)).toEqual([AVTALE_DELT_BOSTED]);
    });

    test('skal fjerne vedlegg ved 46 timer ved montering og beholde ferske vedlegg', async ({ page, mellomlager }) => {
        await gåTilDokumentasjon(page, mellomlager, true);
        const grense = TIDSPUNKT_FOR_MONTERING.getTime() - FØRTISEKS_TIMER_MS;
        const vedleggVedGrensen = (kategori: string) => [
            lagTestvedlegg(`${kategori}-rett-før`, `${kategori}-rett-før.pdf`, new Date(grense + 1).toISOString()),
            lagTestvedlegg(`${kategori}-akkurat`, `${kategori}-akkurat.pdf`, new Date(grense).toISOString()),
            lagTestvedlegg(`${kategori}-rett-etter`, `${kategori}-rett-etter.pdf`, new Date(grense - 1).toISOString()),
        ];
        leggVedTestfiler(mellomlager, [{ behov: AVTALE_DELT_BOSTED, vedlegg: vedleggVedGrensen('avtale') }]);
        await page.clock.setFixedTime(TIDSPUNKT_FOR_MONTERING);

        await gjenopptaDokumentasjon(page);
        await expect
            .poll(() =>
                hentDokumentasjon(mellomlager, AVTALE_DELT_BOSTED).opplastedeVedlegg.map(vedlegg => vedlegg.dokumentId)
            )
            .toEqual(['avtale-rett-før']);
        await expect(
            page.getByText(
                'Det har gått for lang tid siden du startet på søknaden, og dokumentasjonen du har lastet opp tidligere er ikke lenger lagret hos oss.',
                { exact: true }
            )
        ).toBeVisible();
        await expect(page.getByText('Du må laste opp følgende filer på nytt:', { exact: true })).toBeVisible();

        const innsending = page.waitForRequest(erInnsending);
        await page.getByRole('button', { name: 'Send søknad' }).click();
        const søknad: ISøknadKontrakt = (await innsending).postDataJSON();
        expect(hentKontraktdokumentasjon(søknad, AVTALE_DELT_BOSTED).opplastedeVedlegg).toEqual([
            expect.objectContaining({
                dokumentId: 'avtale-rett-før',
                navn: 'avtale-rett-før.pdf',
                tittel: AVTALE_DELT_BOSTED,
            }),
        ]);
    });
});
