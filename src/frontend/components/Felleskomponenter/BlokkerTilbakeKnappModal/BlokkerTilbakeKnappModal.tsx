import DialogContent from '@components/Felleskomponenter/DialogContent';
import TekstBlock from '@components/Felleskomponenter/TekstBlock';
import { useAppContext } from '@context/AppContext';
import { useAppNavigationContext } from '@context/AppNavigationContext';
import { Button, Dialog, HStack } from '@navikt/ds-react';
import { Typografi } from '@typer/common';
import { ESanitySteg } from '@typer/sanity/sanity';

const BlokkerTilbakeKnappModal = () => {
    const { visBlokkerTilbakeKnappModal, settVisBlokkerTilbakeKnappModal } = useAppNavigationContext();

    const { tekster, plainTekst } = useAppContext();
    const blokkerTilbakeknappTekster = tekster()[ESanitySteg.FELLES].modaler.blokkerTilbakeKnapp;

    const håndterAvbryt = () => {
        settVisBlokkerTilbakeKnappModal(false);
    };

    return (
        <Dialog onOpenChange={() => settVisBlokkerTilbakeKnappModal(false)} open={visBlokkerTilbakeKnappModal}>
            <Dialog.Popup width="medium">
                <Dialog.Header>
                    <Dialog.Title>{plainTekst(blokkerTilbakeknappTekster.tittel)}</Dialog.Title>
                </Dialog.Header>
                <DialogContent>
                    <TekstBlock block={blokkerTilbakeknappTekster.tekst} typografi={Typografi.BodyLong} />
                </DialogContent>
                <Dialog.Footer>
                    <HStack gap={'space-16'} align={'center'}>
                        <TekstBlock block={blokkerTilbakeknappTekster.tilDittNav} typografi={Typografi.BodyShort} />
                        <Button onClick={håndterAvbryt}>
                            <TekstBlock block={blokkerTilbakeknappTekster.avbryt} typografi={Typografi.BodyShort} />
                        </Button>
                    </HStack>
                </Dialog.Footer>
            </Dialog.Popup>
        </Dialog>
    );
};

export default BlokkerTilbakeKnappModal;
