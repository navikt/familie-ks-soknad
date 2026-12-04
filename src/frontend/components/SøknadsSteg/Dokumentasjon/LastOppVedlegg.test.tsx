import { Dokumentasjonsbehov } from '@common/typer/kontrakt/dokumentasjon';
import { render, screen } from '@testing-library/react';
import type { IDokumentasjon } from '@typer/dokumentasjon';
import { genererInitiellDokumentasjon } from '@utils/dokumentasjon';
import { spyOnUseApp, TestProvidere } from '@utils/testing';
import { vi } from 'vitest';

import LastOppVedlegg from './LastOppVedlegg';

const sendtInnTidligere = /^DOKUMENTASJON\.sendtInnTidligere/;

describe('LastOppVedlegg', () => {
    it('viser beskrivelse, opplasting og checkbox når dokumentasjonen ikke er sendt inn tidligere', () => {
        spyOnUseApp({});
        const dokumentasjon: IDokumentasjon = {
            ...genererInitiellDokumentasjon(Dokumentasjonsbehov.AVTALE_DELT_BOSTED),
            harSendtInn: false,
        };

        const { container } = render(
            <TestProvidere>
                <LastOppVedlegg dokumentasjon={dokumentasjon} oppdaterDokumentasjon={vi.fn()} />
            </TestProvidere>
        );

        expect(screen.getByText('DOKUMENTASJON.avtaleOmDeltBosted')).toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: sendtInnTidligere })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'DOKUMENTASJON.velgFiler' })).toBeInTheDocument();
        expect(container.querySelector('input[type="file"]')).toBeInTheDocument();
    });

    it('skjuler opplasting og viser avkrysset checkbox når dokumentasjonen er sendt inn tidligere', () => {
        spyOnUseApp({});
        const dokumentasjon: IDokumentasjon = {
            ...genererInitiellDokumentasjon(Dokumentasjonsbehov.AVTALE_DELT_BOSTED),
            harSendtInn: true,
        };

        const { container } = render(
            <TestProvidere>
                <LastOppVedlegg dokumentasjon={dokumentasjon} oppdaterDokumentasjon={vi.fn()} />
            </TestProvidere>
        );

        expect(screen.getByRole('checkbox', { name: sendtInnTidligere })).toBeChecked();
        expect(container.querySelector('input[type="file"]')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'DOKUMENTASJON.velgFiler' })).not.toBeInTheDocument();
    });
});
