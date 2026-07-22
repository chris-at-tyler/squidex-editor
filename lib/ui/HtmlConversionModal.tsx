/*
 * Squidex Headless CMS
 *
 * @license
 * Copyright (c) Squidex UG (haftungsbeschränkt). All rights reserved.
 */

import * as React from 'react';
import { Modal } from './internal';

export interface HtmlConversionModalProps {
    // The error that prevented the visual editor from opening.
    error?: string;

    // The HTML that the visual editor would produce.
    normalized?: string;

    // Invoked when the conversion has been accepted.
    onConvert: () => void;

    // Invoked when the dialog should be closed.
    onClose: () => void;
}

export const HtmlConversionModal = (props: HtmlConversionModalProps) => {
    const {
        error,
        normalized,
        onClose,
        onConvert,
    } = props;

    if (error) {
        return (
            <Modal title='Cannot open visual editor'>
                <div className='squidex-editor-conversion'>
                    <p>The raw value could not be converted to rich HTML. It has not been changed.</p>
                    <p className='squidex-editor-conversion-error'>{error}</p>

                    <div className='squidex-editor-conversion-actions'>
                        <button type='button' className='squidex-editor-button' onClick={onClose}>Close</button>
                    </div>
                </div>
            </Modal>
        );
    }

    return (
        <Modal title='Conversion will change the raw value'>
            <div className='squidex-editor-conversion'>
                <p>The visual editor must normalize this value. Continue only if you want to replace the raw value with the HTML below.</p>

                <label>Visual editor output</label>
                <pre>{normalized}</pre>

                <div className='squidex-editor-conversion-actions'>
                    <button type='button' className='squidex-editor-button' onClick={onConvert}>Convert and open</button>
                    <button type='button' className='squidex-editor-button' onClick={onClose}>Cancel</button>
                </div>
            </div>
        </Modal>
    );
};
