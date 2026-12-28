import { LandDropdown } from '@components/Felleskomponenter/Dropdowns/LandDropdown';
import JaNeiSpm from '@components/Felleskomponenter/JaNeiSpm/JaNeiSpm';
import { DagIMåneden, MånedÅrVelger } from '@components/Felleskomponenter/MånedÅrVelger/MånedÅrVelger';
import { SkjemaFeiloppsummering } from '@components/Felleskomponenter/SkjemaFeiloppsummering/SkjemaFeiloppsummering';
import { SkjemaFeltInput } from '@components/Felleskomponenter/SkjemaFeltInput/SkjemaFeltInput';
import SkjemaModal from '@components/Felleskomponenter/SkjemaModal/SkjemaModal';
import TekstBlock from '@components/Felleskomponenter/TekstBlock';
import { useAppContext } from '@context/AppContext';
import { Box, InlineMessage } from '@navikt/ds-react';
import { ESvar } from '@navikt/familie-form-elements';
import type { IBarnMedISøknad } from '@typer/barn';
import type { IEøsKontantstøttePeriode } from '@typer/perioder';
import { PersonType } from '@typer/personType';
import type { IEøsYtelseTekstinnhold } from '@typer/sanity/modaler/eøsYtelse';
import { dagensDato, gårsdagensDato, sisteDagDenneMåneden } from '@utils/dato';
import { trimWhiteSpace, visFeiloppsummering } from '@utils/hjelpefunksjoner';
import { minTilDatoForPeriode } from '@utils/perioder';
import type { FC } from 'react';

import { KontantstøttePeriodeSpørsmålId } from './spørsmål';
import { type IUsePensjonsperiodeSkjemaParams, useKontantstøttePeriodeSkjema } from './useKontantstøttePeriodeSkjema';

interface Props extends IUsePensjonsperiodeSkjemaParams {
    erÅpen: boolean;
    lukkModal: () => void;
    onLeggTilKontantstøttePeriode: (periode: IEøsKontantstøttePeriode) => void;
    barn: IBarnMedISøknad;
    forklaring?: string;
}

export const KontantstøttePeriodeModal: FC<Props> = ({
    erÅpen,
    lukkModal,
    onLeggTilKontantstøttePeriode,
    barn,
    personType,
    erDød = false,
    forklaring = undefined,
}) => {
    const { tekster } = useAppContext();
    const { skjema, valideringErOk, nullstillSkjema, validerFelterOgVisFeilmelding } = useKontantstøttePeriodeSkjema(
        personType,
        erDød
    );

    const teksterForPersonType: IEøsYtelseTekstinnhold = tekster().FELLES.modaler.eøsYtelse[personType];

    const {
        mottarEøsKontantstøtteNå,
        kontantstøtteLand,
        fraDatoKontantstøttePeriode,
        tilDatoKontantstøttePeriode,
        månedligBeløp,
    } = skjema.felter;

    const onLeggTil = () => {
        if (!validerFelterOgVisFeilmelding()) {
            return false;
        }
        onLeggTilKontantstøttePeriode({
            mottarEøsKontantstøtteNå: {
                id: KontantstøttePeriodeSpørsmålId.mottarEøsKontantstøtteNå,
                svar: mottarEøsKontantstøtteNå.verdi,
            },
            kontantstøtteLand: {
                id: KontantstøttePeriodeSpørsmålId.kontantstøtteLand,
                svar: kontantstøtteLand.verdi,
            },
            fraDatoKontantstøttePeriode: {
                id: KontantstøttePeriodeSpørsmålId.fraDatoKontantstøttePeriode,
                svar: fraDatoKontantstøttePeriode.verdi,
            },
            tilDatoKontantstøttePeriode: {
                id: KontantstøttePeriodeSpørsmålId.tilDatoKontantstøttePeriode,
                svar: tilDatoKontantstøttePeriode.erSynlig ? tilDatoKontantstøttePeriode.verdi : '',
            },
            månedligBeløp: {
                id: KontantstøttePeriodeSpørsmålId.månedligBeløp,
                svar: trimWhiteSpace(månedligBeløp.verdi),
            },
        });

        lukkModal();
        nullstillSkjema();
    };

    const periodenErAvsluttet =
        mottarEøsKontantstøtteNå.verdi === ESvar.NEI || (personType === PersonType.andreForelder && erDød);

    return (
        <SkjemaModal
            erÅpen={erÅpen}
            tittel={teksterForPersonType.tittel}
            forklaring={forklaring}
            onSubmitCallback={onLeggTil}
            submitKnappTekst={<TekstBlock block={teksterForPersonType.leggTilKnapp} />}
            lukkModal={lukkModal}
            valideringErOk={valideringErOk}
            onAvbrytCallback={nullstillSkjema}
        >
            <JaNeiSpm
                skjema={skjema}
                felt={skjema.felter.mottarEøsKontantstøtteNå}
                spørsmålDokument={teksterForPersonType.faarYtelserNaa}
                flettefelter={{ barnetsNavn: barn.navn }}
            />
            {kontantstøtteLand.erSynlig && (
                <LandDropdown
                    felt={skjema.felter.kontantstøtteLand}
                    skjema={skjema}
                    label={
                        <TekstBlock
                            block={
                                periodenErAvsluttet
                                    ? teksterForPersonType.ytelseLandFortid.sporsmal
                                    : teksterForPersonType.ytelseLandNaatid.sporsmal
                            }
                            flettefelter={{ barnetsNavn: barn.navn }}
                        />
                    }
                    kunEøs={true}
                    dynamisk
                    ekskluderNorge
                />
            )}
            {fraDatoKontantstøttePeriode.erSynlig && (
                <MånedÅrVelger
                    felt={skjema.felter.fraDatoKontantstøttePeriode}
                    label={<TekstBlock block={teksterForPersonType.startdato.sporsmal} />}
                    senesteValgbareMåned={periodenErAvsluttet ? gårsdagensDato() : dagensDato()}
                    visFeilmeldinger={skjema.visFeilmeldinger}
                    dagIMåneden={DagIMåneden.FØRSTE_DAG}
                    kanIkkeVæreFremtid={true}
                />
            )}
            {tilDatoKontantstøttePeriode.erSynlig && (
                <MånedÅrVelger
                    felt={skjema.felter.tilDatoKontantstøttePeriode}
                    label={<TekstBlock block={teksterForPersonType.sluttdato.sporsmal} />}
                    tidligsteValgbareMåned={minTilDatoForPeriode(
                        periodenErAvsluttet,
                        skjema.felter.fraDatoKontantstøttePeriode.verdi
                    )}
                    senesteValgbareMåned={periodenErAvsluttet ? sisteDagDenneMåneden() : undefined}
                    dagIMåneden={DagIMåneden.SISTE_DAG}
                    visFeilmeldinger={skjema.visFeilmeldinger}
                    kanIkkeVæreFremtid={periodenErAvsluttet}
                    kanIkkeVæreFortid={!periodenErAvsluttet}
                />
            )}
            {månedligBeløp.erSynlig && (
                <SkjemaFeltInput
                    felt={skjema.felter.månedligBeløp}
                    visFeilmeldinger={skjema.visFeilmeldinger}
                    label={
                        <TekstBlock
                            block={teksterForPersonType.beloepPerMaaned.sporsmal}
                            flettefelter={{ barnetsNavn: barn.navn }}
                        />
                    }
                    tilleggsinfo={
                        <Box marginBlock="space-8">
                            <InlineMessage status={'info'}>
                                <TekstBlock block={teksterForPersonType.beloepPerMaaned.alert} />
                            </InlineMessage>
                        </Box>
                    }
                    htmlSize={15}
                />
            )}
            {visFeiloppsummering(skjema) && <SkjemaFeiloppsummering skjema={skjema} />}
        </SkjemaModal>
    );
};
