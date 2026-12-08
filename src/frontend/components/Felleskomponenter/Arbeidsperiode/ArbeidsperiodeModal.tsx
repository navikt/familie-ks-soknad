import { LandDropdown } from '@components/Felleskomponenter/Dropdowns/LandDropdown';
import JaNeiSpm from '@components/Felleskomponenter/JaNeiSpm/JaNeiSpm';
import { DagIMåneden, MånedÅrVelger } from '@components/Felleskomponenter/MånedÅrVelger/MånedÅrVelger';
import { SkjemaCheckbox } from '@components/Felleskomponenter/SkjemaCheckbox/SkjemaCheckbox';
import { SkjemaFeiloppsummering } from '@components/Felleskomponenter/SkjemaFeiloppsummering/SkjemaFeiloppsummering';
import { SkjemaFeltInput } from '@components/Felleskomponenter/SkjemaFeltInput/SkjemaFeltInput';
import SkjemaModal from '@components/Felleskomponenter/SkjemaModal/SkjemaModal';
import TekstBlock from '@components/Felleskomponenter/TekstBlock';
import { useAppContext } from '@context/AppContext';
import { ESvar } from '@navikt/familie-form-elements';
import type { IBarnMedISøknad } from '@typer/barn';
import type { IArbeidsperiode } from '@typer/perioder';
import { PersonType } from '@typer/personType';
import type { IArbeidsperiodeTekstinnhold } from '@typer/sanity/modaler/arbeidsperiode';
import { dagensDato, gårsdagensDato, sisteDagDenneMåneden } from '@utils/dato';
import { trimWhiteSpace, visFeiloppsummering } from '@utils/hjelpefunksjoner';
import { minTilDatoForPeriode } from '@utils/perioder';
import { svarForSpørsmålMedUkjent } from '@utils/spørsmål';
import type { FC } from 'react';

import { ArbeidsperiodeSpørsmålsId } from './spørsmål';
import { type IUseArbeidsperiodeSkjemaParams, useArbeidsperiodeSkjema } from './useArbeidsperiodeSkjema';

interface ArbeidsperiodeModalProps extends IUseArbeidsperiodeSkjemaParams {
    erÅpen: boolean;
    lukkModal: () => void;
    onLeggTilArbeidsperiode: (periode: IArbeidsperiode) => void;
    gjelderUtlandet: boolean;
    barn?: IBarnMedISøknad;
    forklaring?: string;
}

export const ArbeidsperiodeModal: FC<ArbeidsperiodeModalProps> = ({
    erÅpen,
    lukkModal,
    onLeggTilArbeidsperiode,
    gjelderUtlandet = false,
    personType,
    erDød = false,
    barn,
    forklaring = undefined,
}) => {
    const { tekster, plainTekst } = useAppContext();
    const { skjema, valideringErOk, nullstillSkjema, validerFelterOgVisFeilmelding } = useArbeidsperiodeSkjema(
        gjelderUtlandet,
        personType,
        erDød
    );

    const teksterForModal: IArbeidsperiodeTekstinnhold = tekster().FELLES.modaler.arbeidsperiode[personType];

    const {
        arbeidsperiodeAvsluttet,
        arbeidsperiodeLand,
        arbeidsgiver,
        fraDatoArbeidsperiode,
        tilDatoArbeidsperiode,
        tilDatoArbeidsperiodeUkjent,
        adresse,
        adresseUkjent,
    } = skjema.felter;

    const onLeggTil = () => {
        if (!validerFelterOgVisFeilmelding()) {
            return false;
        }
        onLeggTilArbeidsperiode({
            arbeidsperiodeAvsluttet: {
                id: ArbeidsperiodeSpørsmålsId.arbeidsperiodeAvsluttet,
                svar: arbeidsperiodeAvsluttet.verdi,
            },
            arbeidsperiodeland: {
                id: ArbeidsperiodeSpørsmålsId.arbeidsperiodeLand,
                svar: arbeidsperiodeLand.verdi,
            },
            arbeidsgiver: {
                id: ArbeidsperiodeSpørsmålsId.arbeidsgiver,
                svar: trimWhiteSpace(arbeidsgiver.verdi),
            },
            fraDatoArbeidsperiode: {
                id: ArbeidsperiodeSpørsmålsId.fraDatoArbeidsperiode,
                svar: fraDatoArbeidsperiode.verdi,
            },
            tilDatoArbeidsperiode: {
                id: ArbeidsperiodeSpørsmålsId.tilDatoArbeidsperiode,
                svar: svarForSpørsmålMedUkjent(tilDatoArbeidsperiodeUkjent, tilDatoArbeidsperiode),
            },
            adresse: {
                id: ArbeidsperiodeSpørsmålsId.adresse,
                svar: svarForSpørsmålMedUkjent(adresseUkjent, adresse),
            },
        });

        lukkModal();
        nullstillSkjema();
    };

    const periodenErAvsluttet =
        arbeidsperiodeAvsluttet.verdi === ESvar.JA || (personType === PersonType.andreForelder && erDød);

    const adresseTekst = periodenErAvsluttet ? teksterForModal.adresseFortid : teksterForModal.adresseNaatid;

    return (
        <SkjemaModal
            erÅpen={erÅpen}
            tittel={teksterForModal.tittel}
            forklaring={forklaring}
            flettefelter={{ gjelderUtland: gjelderUtlandet }}
            onSubmitCallback={onLeggTil}
            submitKnappTekst={<TekstBlock block={teksterForModal.leggTilKnapp} />}
            lukkModal={lukkModal}
            valideringErOk={valideringErOk}
            onAvbrytCallback={nullstillSkjema}
        >
            {arbeidsperiodeAvsluttet.erSynlig && (
                <JaNeiSpm
                    skjema={skjema}
                    felt={skjema.felter.arbeidsperiodeAvsluttet}
                    spørsmålDokument={teksterForModal.arbeidsperiodenAvsluttet}
                />
            )}
            {arbeidsperiodeLand.erSynlig && (
                <LandDropdown
                    felt={skjema.felter.arbeidsperiodeLand}
                    skjema={skjema}
                    label={
                        <TekstBlock
                            block={
                                periodenErAvsluttet
                                    ? teksterForModal.hvilketLandFortid.sporsmal
                                    : teksterForModal.hvilketLandNaatid.sporsmal
                            }
                            flettefelter={{ barnetsNavn: barn?.navn }}
                        />
                    }
                    dynamisk
                    ekskluderNorge
                />
            )}
            {arbeidsgiver.erSynlig && (
                <SkjemaFeltInput
                    felt={skjema.felter.arbeidsgiver}
                    visFeilmeldinger={skjema.visFeilmeldinger}
                    label={<TekstBlock block={teksterForModal.arbeidsgiver.sporsmal} />}
                />
            )}
            {fraDatoArbeidsperiode.erSynlig && (
                <MånedÅrVelger
                    felt={skjema.felter.fraDatoArbeidsperiode}
                    label={<TekstBlock block={teksterForModal.startdato.sporsmal} />}
                    senesteValgbareMåned={periodenErAvsluttet ? gårsdagensDato() : dagensDato()}
                    visFeilmeldinger={skjema.visFeilmeldinger}
                    dagIMåneden={DagIMåneden.FØRSTE_DAG}
                    kanIkkeVæreFremtid={true}
                />
            )}
            {tilDatoArbeidsperiode.erSynlig && (
                <div>
                    <MånedÅrVelger
                        felt={skjema.felter.tilDatoArbeidsperiode}
                        label={
                            <TekstBlock
                                block={
                                    periodenErAvsluttet
                                        ? teksterForModal.sluttdatoFortid.sporsmal
                                        : teksterForModal.sluttdatoFremtid.sporsmal
                                }
                            />
                        }
                        tidligsteValgbareMåned={minTilDatoForPeriode(
                            periodenErAvsluttet,
                            skjema.felter.fraDatoArbeidsperiode.verdi
                        )}
                        senesteValgbareMåned={periodenErAvsluttet ? sisteDagDenneMåneden() : undefined}
                        dagIMåneden={DagIMåneden.SISTE_DAG}
                        kanIkkeVæreFremtid={periodenErAvsluttet}
                        visFeilmeldinger={skjema.visFeilmeldinger}
                        kanIkkeVæreFortid={!periodenErAvsluttet}
                        disabled={skjema.felter.tilDatoArbeidsperiodeUkjent.verdi === ESvar.JA}
                    />

                    <SkjemaCheckbox
                        felt={skjema.felter.tilDatoArbeidsperiodeUkjent}
                        label={plainTekst(teksterForModal.sluttdatoFremtid.checkboxLabel)}
                    />
                </div>
            )}
            <div>
                <SkjemaFeltInput
                    felt={skjema.felter.adresse}
                    visFeilmeldinger={skjema.visFeilmeldinger}
                    label={plainTekst(adresseTekst.sporsmal)}
                    disabled={skjema.felter.adresseUkjent.verdi === ESvar.JA}
                    description={plainTekst(adresseTekst.beskrivelse)}
                />
                <SkjemaCheckbox felt={skjema.felter.adresseUkjent} label={plainTekst(adresseTekst.checkboxLabel)} />
            </div>
            {visFeiloppsummering(skjema) && <SkjemaFeiloppsummering skjema={skjema} />}
        </SkjemaModal>
    );
};
