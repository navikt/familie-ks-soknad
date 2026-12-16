import { useAppContext } from '@context/AppContext';
import { Button, Dialog } from '@navikt/ds-react';
import type { FC } from 'react';

import styles from './SlettSøknadenModal.module.css';

interface ISlettSøkadenModalProps {
    open: boolean;
    avbryt: () => void;
    startPåNytt: () => void;
}

export const SlettSøknadenModal: FC<ISlettSøkadenModalProps> = ({ open, avbryt, startPåNytt }) => {
    const { tekster, plainTekst } = useAppContext();

    const startPåNyttTekster = tekster().FELLES.modaler.startPåNytt;

    return (
        <Dialog open={open} onOpenChange={avbryt}>
            <Dialog.Popup width="small">
                <Dialog.Header>
                    <Dialog.Title className={styles.heading}>
                        {plainTekst(startPåNyttTekster.startPaaNyttTittel)}
                    </Dialog.Title>
                </Dialog.Header>
                <Dialog.Footer>
                    <Button variant={'secondary'} type="button" onClick={avbryt}>
                        {plainTekst(startPåNyttTekster.startPaaNyttAvbryt)}
                    </Button>
                    <Button variant={'danger'} type="button" onClick={startPåNytt}>
                        {plainTekst(startPåNyttTekster.startNySoeknadKnapp)}
                    </Button>
                </Dialog.Footer>
            </Dialog.Popup>
        </Dialog>
    );
};
