/*
 * Squidex Headless CMS
 *
 * @license
 * Copyright (c) Squidex UG (haftungsbeschränkt). All rights reserved.
 */

import { CountExtension } from '@remirror/extension-count';
import { useEditorState, useExtension } from '@remirror/react';
import { useDebouncedMemo } from '../utils';

export interface CounterProps {
    // The raw HTML to count instead of the visual editor state.
    html?: string;
}

export const Counter = ({ html }: CounterProps) => {
    const extension = useExtension(CountExtension);
    const state = useEditorState();

    const counts = useDebouncedMemo(300, () => {
        if (html !== undefined) {
            return countHtml(html);
        }

        return {
            characters: extension.getCharacterCount(state),
            words: extension.getWordCount(state),
        };
    }, [extension, html, state]);

    return (
        <div>
            Words: <strong>{counts.words}</strong>, Characters: <strong>{counts.characters}</strong>
        </div>
    );
};

function countHtml(html: string) {
    const root = document.createElement('div');
    root.innerHTML = html;

    const blocks = Array.from(root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, pre, li, div'))
        .filter(element => {
            if (element.matches('li, div')) {
                return !element.querySelector('p, h1, h2, h3, h4, h5, h6, pre, li, div');
            }

            return true;
        });

    const characterText = blocks.length > 0 ? blocks.map(element => element.textContent || '').join(' ') : root.textContent || '';
    const wordText = blocks.length > 0 ? blocks.map(getTextWithBreaks).join(' ') : getTextWithBreaks(root);

    return {
        characters: characterText.length,
        words: wordText.match(/\S+/g)?.length || 0,
    };
}

function getTextWithBreaks(element: Element): string {
    let result = '';

    for (const node of element.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
            result += node.textContent || '';
        } else if (node instanceof HTMLBRElement) {
            result += ' ';
        } else if (node instanceof Element) {
            result += getTextWithBreaks(node);
        }
    }

    return result;
}
