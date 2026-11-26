import miljø from '@common/miljø';
import { erModellMismatchResponsRessurs } from '@common/modellversjon';
import type { ISøknadKontrakt } from '@common/typer/kontrakt/søknadKontrakt';
import { useAppContext } from '@context/AppContext';
import { useSpråkContext } from '@context/SpråkContext';
import { captureException } from '@nais/apm';
import { byggFeiletRessurs, type Ressurs, RessursStatus } from '@navikt/familie-typer';
import type { IKvittering } from '@typer/kvittering';
import { dataISøknadKontraktFormat } from '@utils/mappingTilKontrakt/søknad';
import { sendInn } from '@utils/sendInnSkjema';
import type { AxiosError } from 'axios';

export const useSendInnSkjema = (): {
    sendInnSkjema: () => Promise<[boolean, ISøknadKontrakt]>;
} => {
    const {
        axiosRequest,
        søknad,
        settInnsendingStatus,
        settSisteModellVersjon,
        tekster,
        tilRestLocaleRecord,
        plainTekst,
    } = useAppContext();
    const { soknadApiProxyUrl } = miljø();
    const { valgtLocale } = useSpråkContext();
    const sendInnSkjema = async (): Promise<[boolean, ISøknadKontrakt]> => {
        settInnsendingStatus({ status: RessursStatus.HENTER });

        const kontraktVersjon = 6;

        try {
            const formatert: ISøknadKontrakt = dataISøknadKontraktFormat(
                valgtLocale,
                søknad,
                tekster(),
                tilRestLocaleRecord,
                kontraktVersjon,
                plainTekst
            );

            const res = await sendInn<ISøknadKontrakt>(
                formatert,
                axiosRequest,
                `${soknadApiProxyUrl}/soknad/kontantstotte/v${kontraktVersjon}`,
                (res: AxiosError) => {
                    const responseData = res.response?.data as Ressurs<IKvittering>;
                    if (responseData && erModellMismatchResponsRessurs(responseData)) {
                        settSisteModellVersjon(responseData.data.modellVersjon);
                    } else {
                        //Denne skal feile mykt, med en custom feilmelding til brukeren. Kaster dermed ingen feil her.
                        captureException(new Error('Klarte ikke sende inn søknaden', { cause: res.message }));
                    }
                }
            );

            settInnsendingStatus(res);

            return [res.status === RessursStatus.SUKSESS, formatert];
        } catch (error) {
            // Uten feilstatus laster «Send søknad» for alltid når mappingen kaster. Bare HENTER erstattes, så et svar
            // fra innsendingen aldri overskrives.
            settInnsendingStatus(forrige =>
                forrige.status === RessursStatus.HENTER ? byggFeiletRessurs('Søknaden feilet på innsending') : forrige
            );
            throw new Error('Søknaden feilet på innsending', { cause: error });
        }
    };

    return {
        sendInnSkjema,
    };
};
