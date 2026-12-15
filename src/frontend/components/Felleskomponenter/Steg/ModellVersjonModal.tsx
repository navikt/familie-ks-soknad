import DialogContent from '@components/Felleskomponenter/DialogContent';
import TekstBlock from '@components/Felleskomponenter/TekstBlock';
import { useAppContext } from '@context/AppContext';
import { XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import { Button, Dialog } from '@navikt/ds-react';
import { Typografi } from '@typer/common';
import type { FC } from 'react';

const ModellVersjonModal: FC<{ erÅpen: boolean }> = ({ erÅpen }) => {
    const { tekster, plainTekst } = useAppContext();

    const mistetInformasjonenDinTekster = tekster().FELLES.modaler.mistetInformasjonenDin;

    const refresh = () => window.location.reload();

    return (
        <Dialog open={erÅpen} onOpenChange={refresh}>
            <Dialog.Popup width="medium">
                <Dialog.Header>
                    <Dialog.Title>
                        <XMarkOctagonFillIcon color="var(--a-surface-danger)" />{' '}
                        {plainTekst(mistetInformasjonenDinTekster.tittel)}
                    </Dialog.Title>
                </Dialog.Header>
                <DialogContent>
                    <TekstBlock block={mistetInformasjonenDinTekster.info} typografi={Typografi.BodyLong} />
                </DialogContent>
                <Dialog.Footer>
                    <Button onClick={refresh}>
                        <TekstBlock block={mistetInformasjonenDinTekster.knapp} typografi={Typografi.BodyShort} />
                    </Button>
                </Dialog.Footer>
            </Dialog.Popup>
        </Dialog>
    );
};

export default ModellVersjonModal;
