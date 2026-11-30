import { Dokumentasjonsbehov } from '@common/typer/kontrakt/dokumentasjon';
import type { LocaleRecordBlock } from '@common/typer/locale';
import type { IDokumentasjon } from '@typer/dokumentasjon';
import type { ITekstinnhold } from '@typer/sanity/tekstInnhold';

export const formaterFilstørrelse = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / k ** i).toFixed(dm))} ${sizes[i]}`;
};

export const genererInitiellDokumentasjon = (dokumentasjonsbehov: Dokumentasjonsbehov): IDokumentasjon => ({
    dokumentasjonsbehov,
    gjelderForBarnId: [],
    gjelderForSøker: false,
    harSendtInn: false,
    opplastedeVedlegg: [],
});

export const erDokumentasjonRelevant = (dokumentasjon: IDokumentasjon): boolean =>
    dokumentasjon.gjelderForSøker || dokumentasjon.gjelderForBarnId.length > 0;

const kjenteDokumentasjonsbehov: string[] = Object.values(Dokumentasjonsbehov);

// Søknader mellomlagret før ANNEN_DOKUMENTASJON ble fjernet har en slik post fra initialStateSøknad.
// Uten filteret lister 46-timersryddingen vedleggene i advarselen om utløpte filer.
export const fjernUkjenteDokumentasjonsbehov = (dokumentasjon: IDokumentasjon[]): IDokumentasjon[] =>
    dokumentasjon.filter(dok => kjenteDokumentasjonsbehov.includes(dok.dokumentasjonsbehov));

export const hentRelevateDokumentasjoner = (dokumentasjon: IDokumentasjon[]) =>
    dokumentasjon.filter(dokumentasjon => erDokumentasjonRelevant(dokumentasjon));

// Teksten vises i PDF-en når søknaden ikke har vedlegg. Mangler den i Sanity, sendes søknaden uten den.
export const ingenVedleggTekstTilPdf = (tekster: ITekstinnhold): LocaleRecordBlock[] =>
    tekster.DOKUMENTASJON.ingenVedlegg ? [tekster.DOKUMENTASJON.ingenVedlegg] : [];
