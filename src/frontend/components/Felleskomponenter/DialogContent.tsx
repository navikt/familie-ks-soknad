import { Box, Dialog } from '@navikt/ds-react';
import type { ReactNode } from 'react';

interface Props {
    children?: ReactNode;
}

function DialogContent({ children }: Props) {
    return (
        <Dialog.Body>
            <Box marginBlock="space-16 space-0">{children}</Box>
        </Dialog.Body>
    );
}

export default DialogContent;
