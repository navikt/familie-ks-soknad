import useModal from '@components/Felleskomponenter/SkjemaModal/useModal';
import Steg from '@components/Felleskomponenter/Steg/Steg';
import TekstBlock from '@components/Felleskomponenter/TekstBlock';
import { useAppContext } from '@context/AppContext';
import { ErrorMessage, FormSummary, InlineMessage } from '@navikt/ds-react';
import { ESanitySteg } from '@typer/sanity/sanity';
import type { FC } from 'react';

import Barnekort from './Barnekort/Barnekort';
import type { IVelgBarnTekstinnhold } from './innholdTyper';
import LeggTilBarnModal from './LeggTilBarn/LeggTilBarnModal';
import { NyttBarnKort } from './LeggTilBarn/NyttBarnKort';
import { VelgBarnFeilmeldingId } from './spørsmål';
import { useVelgBarn } from './useVelgBarn';

const VelgBarn: FC = () => {
    const { søknad, tekster } = useAppContext();
    const {
        lukkModal: lukkLeggTilBarnModal,
        åpneModal: åpneLeggTilBarnModal,
        erÅpen: erLeggTilBarnModalÅpen,
    } = useModal();
    const {
        skjema,
        validerFelterOgVisFeilmelding,
        valideringErOk,
        oppdaterSøknad,
        håndterVelgBarnToggle,
        barnSomSkalVæreMed,
        fjernBarn,
    } = useVelgBarn();

    const barnFraRespons = søknad.søker.barn;
    const barnManueltLagtTil = søknad.barnRegistrertManuelt;
    const barn = barnFraRespons.concat(barnManueltLagtTil);
    const finnesBarnUnder1År = barnSomSkalVæreMed.some(barn => barn.erUnder11Mnd);

    const teksterForSteg: IVelgBarnTekstinnhold = tekster()[ESanitySteg.VELG_BARN];
    const { velgBarnTittel, velgBarnGuide, velgBarnListeTittel, kanIkkeBestemmeRettUnder1Aar } = teksterForSteg;

    return (
        <>
            <Steg
                tittel={<TekstBlock block={velgBarnTittel} />}
                guide={<TekstBlock block={velgBarnGuide} />}
                skjema={{
                    validerFelterOgVisFeilmelding,
                    valideringErOk,
                    skjema,
                    settSøknadsdataCallback: () => {
                        return oppdaterSøknad();
                    },
                }}
            >
                {barn.length > 0 && (
                    <FormSummary>
                        <FormSummary.Header>
                            <FormSummary.Heading level="3">
                                <TekstBlock block={velgBarnListeTittel} />
                            </FormSummary.Heading>
                        </FormSummary.Header>
                        <FormSummary.Answers>
                            {barn.map(barnet => (
                                <Barnekort
                                    key={barnet.id}
                                    visFeilmelding={
                                        skjema.visFeilmeldinger &&
                                        skjema.felter.barnMedISøknad.valideringsstatus === 'FEIL'
                                    }
                                    barn={barnet}
                                    velgBarnCallback={håndterVelgBarnToggle}
                                    barnSomSkalVæreMed={barnSomSkalVæreMed}
                                    fjernBarnCallback={fjernBarn}
                                />
                            ))}
                            {skjema.visFeilmeldinger &&
                                skjema.felter.barnMedISøknad.valideringsstatus === 'FEIL' &&
                                !!skjema.felter.barnMedISøknad.feilmelding && (
                                    <ErrorMessage id={VelgBarnFeilmeldingId} showIcon>
                                        {skjema.felter.barnMedISøknad.feilmelding}
                                    </ErrorMessage>
                                )}
                        </FormSummary.Answers>
                    </FormSummary>
                )}
                <NyttBarnKort onLeggTilBarn={åpneLeggTilBarnModal} />
                {finnesBarnUnder1År && (
                    <InlineMessage status={'warning'}>
                        <TekstBlock block={kanIkkeBestemmeRettUnder1Aar} />
                    </InlineMessage>
                )}
            </Steg>
            {erLeggTilBarnModalÅpen && (
                <LeggTilBarnModal erÅpen={erLeggTilBarnModalÅpen} lukkModal={lukkLeggTilBarnModal} />
            )}
        </>
    );
};

export default VelgBarn;
