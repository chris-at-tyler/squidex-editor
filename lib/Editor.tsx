/*
 * Squidex Headless CMS
 *
 * @license
 * Copyright (c) Squidex UG (haftungsbeschränkt). All rights reserved.
 */

import { CountExtension } from '@remirror/extension-count';
import { CodeBlockLanguageSelect } from '@remirror/extension-react-language-select';
import { CommandButton, CommandButtonGroup, EditorComponent, FloatingToolbar, HeadingLevelButtonGroup, HistoryButtonGroup, InsertHorizontalRuleButton, NodeViewComponentProps, Remirror, ThemeProvider, ToggleBlockquoteButton, ToggleBoldButton, ToggleBulletListButton, ToggleCodeBlockButton, ToggleCodeButton, ToggleItalicButton, ToggleOrderedListButton, ToggleUnderlineButton, Toolbar, useActive, useCurrentSelection, useRemirror } from '@remirror/react';
import { AllStyledComponent } from '@remirror/styles/emotion';
import classNames from 'classnames';
import * as React from 'react';
import { cx, ExtensionCodeBlockTheme } from 'remirror';
import { AnnotationExtension, BlockquoteExtension, BoldExtension, BulletListExtension, CodeBlockExtension, CodeExtension, HardBreakExtension, HeadingExtension, HorizontalRuleExtension, ImageExtension, ItalicExtension, LinkExtension, ListItemExtension, MarkdownExtension, OrderedListExtension, StrikeExtension, TrailingNodeExtension, UnderlineExtension } from 'remirror/extensions';
import { BackspaceKeyExtension, ClassNameExtension, ClipboardExtension, ContentLinkExtension, CustomImageView, OnChangeLink, PlainHtmlExtension } from './extensions';
import { EditorProps, EditorValue } from './props';
import { AddAITextButton, AddAssetsButton, AddContentsButton, AddHtmlButton, AnnotateButton, AnnotationView, ClassNameButton, Counter, FocusHandler, HtmlConversionModal, LinkButtons, LinkModal, MarkupView, StopClick, TitleModal } from './ui';
import { Icon } from './ui/internal';
import { EditableNode, htmlToMarkdown, markdownToHtml, supportedLanguages, useDebounceBoolean, useStoredBoolean } from './utils';
import './Editor.scss';

export const Editor = (props: EditorProps) => {
    const {
        annotations,
        appName,
        canAddAnnotation,
        canSelectAIText,
        canSelectAssets,
        canSelectContents,
        classNames,
        isDisabled,
        mode,
        onAnnotationCreate,
        onAnnotationsFocus,
        onAnnotationsUpdate,
        onChange,
        onEditAsset,
        onEditContent,
        onSelectAIText,
        onSelectAssets,
        onSelectContents,
        onUpload,
        value,
    } = props;

    const baseUrl = React.useMemo(() => {
        let result = props.baseUrl;

        if (result.endsWith('/')) {
            result = result.substring(0, result.length - 1);
        }

        return result;
    }, [props.baseUrl]);

    const [modalTitle, setModalTitle] = React.useState<EditableNode | undefined | null>();
    const [modalLink, setModalLink] = React.useState<boolean>(false);
    const [markup, setMarkup] = React.useState<boolean>(() => shouldStartInRawMode(mode, value));
    const [markupValue, setMarkupValue] = React.useState<EditorValue>(value);
    const [visualValue, setVisualValue] = React.useState<EditorValue>(value);
    const [htmlConversion, setHtmlConversion] = React.useState<HtmlConversion>();
    const valuePrevious = React.useRef<EditorValue>(value);
    const visualValueChecked = React.useRef(false);
    const [toolbar, setToolbar] = useStoredBoolean('toolbar');

    const doOpenModalLink = React.useCallback(() => {
        setModalLink(true);
    }, []);

    const doCloseModalLink = React.useCallback(() => {
        setModalLink(false);
    }, []);

    const doCloseModalTitle = React.useCallback(() => {
        setModalTitle(null);
    }, []);

    const extensions = React.useCallback(() => {
        return [
            new AnnotationExtension({}),
            new BackspaceKeyExtension(),
            new BlockquoteExtension(),
            new BoldExtension({}),
            new BulletListExtension({ enableSpine: true }),
            new ClassNameExtension({ classNames: classNames || [] }),
            new ClipboardExtension({ mode }),
            new CodeBlockExtension({ supportedLanguages, nodeOverride: { selectable: false } }),
            new CodeExtension(),
            new ContentLinkExtension({
                appName,
                baseUrl,
                onEditContent
            }),
            new CountExtension({}),
            new HardBreakExtension(),
            new HeadingExtension({}),
            new HorizontalRuleExtension({}),
            new ImageExtension({ uploadHandler: onUpload, nodeOverride: { selectable: true} }),
            new ItalicExtension(),
            new LinkExtension({
                autoLink: true,
                markOverride: {
                    excludes: undefined
                }
            }),
            new ListItemExtension({
                enableCollapsible: true
            }),
            new MarkdownExtension({
                copyAsMarkdown: mode === 'Markdown',
                htmlToMarkdown,
                htmlSanitizer: undefined,
                markdownToHtml
            }),
            new OrderedListExtension(),
            new PlainHtmlExtension(),
            new StrikeExtension(),
            new TrailingNodeExtension({}),
            new UnderlineExtension(),
        ];
    }, [appName, baseUrl, classNames, mode, onEditContent, onUpload]);

    const { manager, getContext } = useRemirror({
        stringHandler: mode === 'Markdown' ? 'markdown' : 'html',
        selection: 'start',
        content: value as never,
        nodeViewComponents: {
            'image': (props: NodeViewComponentProps) => {
                return (
                    <CustomImageView {...props}
                        appName={appName}
                        baseUrl={baseUrl}
                        onEditNode={setModalTitle}
                        onEditAsset={onEditAsset}
                    />
                );
            }
        },
        extensions,
    });

    const normalizeHtml = React.useCallback((source: string) => {
        const state = manager.createState({ content: source, stringHandler: 'html' });

        return manager.store.helpers.getHTML(state);
    }, [manager]);

    React.useEffect(() => {
        const valueChanged = valuePrevious.current !== value;
        if (!valueChanged && visualValueChecked.current) {
            return;
        }

        valuePrevious.current = value;
        visualValueChecked.current = true;

        if (mode !== 'Html') {
            return;
        }

        if (markup) {
            if (valueChanged) {
                setMarkupValue(value);
            }

            return;
        }

        const source = typeof value === 'string' ? value : '';

        if (valueChanged) {
            setVisualValue(value);
        }

        try {
            if (normalizeHtml(source) === source) {
                return;
            }
        } catch {
            // Unsupported values must stay in the raw editor.
        }

        setMarkupValue(value);
        setMarkup(true);
    }, [markup, mode, normalizeHtml, value]);

    const getMarkupValue = React.useCallback((): EditorValue => {
        const context = getContext();
        if (!context) {
            return value;
        }

        const { doc } = context.getState();

        switch (mode) {
            case 'Markdown':
                return context.helpers.getMarkdown({ doc } as never);
            case 'Html':
                return context.helpers.getHTML({ doc } as never);
            default:
                return doc;
        }
    }, [getContext, mode, value]);

    const doToggleMarkup = React.useCallback(() => {
        if (!markup) {
            setMarkupValue(getMarkupValue());
            setMarkup(true);
            return;
        }

        if (mode === 'Html') {
            const source = typeof markupValue === 'string' ? markupValue : '';

            try {
                const normalized = normalizeHtml(source);

                if (normalized !== source) {
                    setHtmlConversion({ normalized });
                    return;
                }

                setVisualValue(source);
                getContext()?.setContent(source);
            } catch (error) {
                setHtmlConversion({ error: getErrorMessage(error) });
                return;
            }
        }

        setMarkup(false);
    }, [getContext, getMarkupValue, markup, markupValue, mode, normalizeHtml]);

    const doCloseHtmlConversion = React.useCallback(() => {
        setHtmlConversion(undefined);
    }, []);

    const doConvertHtml = React.useCallback(() => {
        const normalized = htmlConversion?.normalized;
        if (normalized === undefined) {
            return;
        }

        setMarkupValue(normalized);
        setVisualValue(normalized);
        getContext()?.setContent(normalized);
        onChange?.(normalized);
        setHtmlConversion(undefined);
        setMarkup(false);
    }, [getContext, htmlConversion, onChange]);

    const doChangeMarkup = React.useCallback((value: string) => {
        setMarkupValue(value);

        if (mode === 'Html') {
            onChange?.(value);
        } else {
            getContext()?.setContent(value);
        }
    }, [getContext, mode, onChange]);

    const markupLabel = React.useMemo(() => {
        if (markup) {
            return mode === 'Html' ? 'Open visual editor' : 'Show visual editor';
        }

        switch (mode) {
            case 'Html':
                return 'Edit raw text';
            case 'Markdown':
                return 'Edit Markdown';
            default:
                return 'Show source (readonly)';
        }
    }, [markup, mode]);

    return (
        <AllStyledComponent>
            <ThemeProvider theme={{
                color: {
                    primary: '#3389ff',
                    active: {
                        primary: '#3389ff'
                    }
                }
            }}>
                <Remirror classNames={isDisabled ? ['squidex-editor-disabled'] : []} manager={manager}>
                    <div className='squidex-editor-menu'>
                        <Toolbar>
                            <fieldset className='squidex-editor-menu-group' disabled={markup || isDisabled}>
                                <HistoryButtonGroup />

                                <HeadingLevelButtonGroup showAll />

                                <CommandButtonGroup>
                                    <ToggleBoldButton />
                                    <ToggleItalicButton />
                                    <ToggleUnderlineButton />
                                    <ToggleCodeButton />
                                </CommandButtonGroup>

                                <CommandButtonGroup>
                                    <ToggleBlockquoteButton />
                                    <ToggleCodeBlockButton />

                                    <InsertHorizontalRuleButton />
                                </CommandButtonGroup>

                                <CommandButtonGroup>
                                    <ToggleBulletListButton />
                                    <ToggleOrderedListButton />
                                </CommandButtonGroup>

                                {mode !== 'Markdown' && classNames && classNames.length > 0 &&
                                    <CommandButtonGroup>
                                        <ClassNameButton />
                                    </CommandButtonGroup>
                                }

                                <CommandButtonGroup>
                                    <LinkButtons onEdit={doOpenModalLink} />
                                </CommandButtonGroup>

                                <CommandButtonGroup>
                                    {canSelectAssets && onSelectAssets &&
                                        <AddAssetsButton onSelectAssets={onSelectAssets} />
                                    }

                                    {canSelectContents && onSelectContents &&
                                        <AddContentsButton onSelectContents={onSelectContents} />
                                    }

                                    {canSelectAIText && onSelectAIText &&
                                        <AddAITextButton onSelectAIText={onSelectAIText} />
                                    }
                                </CommandButtonGroup>

                                {canAddAnnotation && onAnnotationCreate &&
                                    <CommandButtonGroup>
                                        <AnnotateButton onAnnotationCreate={onAnnotationCreate} />
                                    </CommandButtonGroup>
                                }

                                {mode !== 'Markdown' &&
                                    <CommandButtonGroup>
                                        <AddHtmlButton />
                                    </CommandButtonGroup>
                                }
                            </fieldset>

                            <fieldset className='squidex-editor-menu-group'>
                                <CommandButtonGroup>
                                    <CommandButton commandName='toggleMarkup' enabled={!isDisabled} onSelect={doToggleMarkup} label={markupLabel} aria-label={markupLabel}
                                        icon={<Icon type={markup ? 'Preview' : 'Edit'} />} />
                                </CommandButtonGroup>
                            </fieldset>
                        </Toolbar>
                    </div>

                    <FocusHandler className='squidex-editor-main'>
                        <div>
                            {(!markup || mode !== 'Html') &&
                                <OnChangeLink mode={mode} onChange={onChange} value={mode === 'Html' ? visualValue : value} />
                            }

                            <EditorComponent />

                            {markup ? (
                                <StopClick>
                                    <MarkupView value={markupValue} mode={mode} editable={!isDisabled && mode !== 'State'} onChange={doChangeMarkup} />

                                    {mode === 'Html' && htmlConversion &&
                                        <HtmlConversionModal
                                            error={htmlConversion.error}
                                            normalized={htmlConversion.normalized}
                                            onClose={doCloseHtmlConversion}
                                            onConvert={doConvertHtml}
                                        />
                                    }
                                </StopClick>
                            ) : (
                                <>
                                    {modalLink ? (
                                        <LinkModal onClose={doCloseModalLink} />
                                    ) : modalTitle ? (
                                        <TitleModal node={modalTitle} onClose={doCloseModalTitle} />
                                    ) : toolbar ? (
                                        <ToolbarWrapper onLinkModal={doOpenModalLink} />
                                    ) : null}

                                    <CodeBlockLanguageSelect
                                        offset={{ x: 5, y: 5 }}
                                        className={cx(
                                            ExtensionCodeBlockTheme.LANGUAGE_SELECT_POSITIONER,
                                            ExtensionCodeBlockTheme.LANGUAGE_SELECT_WIDTH,
                                        )}
                                    />

                                    <AnnotationView
                                        annotations={annotations}
                                        onAnnotationsFocus={onAnnotationsFocus}
                                        onAnnotationsUpdate={onAnnotationsUpdate}
                                    />
                                </>
                            )}
                        </div>
                    </FocusHandler>

                    <div className='squidex-editor-counter'>
                        <label>
                            <input type="checkbox" checked={toolbar} onChange={ev => setToolbar(ev.target.checked)} />

                            Floating Toolbar
                        </label>

                        <Counter html={markup && mode === 'Html' ? (typeof markupValue === 'string' ? markupValue : '') : undefined} />
                    </div>
                </Remirror>
            </ThemeProvider>
        </AllStyledComponent>
    );
};

interface HtmlConversion {
    error?: string;
    normalized?: string;
}

function shouldStartInRawMode(mode: EditorProps['mode'], value: EditorValue) {
    if (mode !== 'Html' || typeof value !== 'string') {
        return false;
    }

    const template = document.createElement('template');
    template.innerHTML = value;

    for (const node of template.content.childNodes) {
        if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
            return true;
        }

        if (node.nodeType === Node.ELEMENT_NODE && !VISUAL_ROOT_ELEMENTS.has((node as Element).tagName)) {
            return true;
        }

        if (node.nodeType !== Node.TEXT_NODE && node.nodeType !== Node.ELEMENT_NODE) {
            return true;
        }
    }

    return value.trim().length === 0;
}

function getErrorMessage(error: unknown) {
    if (error instanceof Error && error.message) {
        return error.message;
    }

    return 'The visual editor does not support this value.';
}

const VISUAL_ROOT_ELEMENTS = new Set([
    'BLOCKQUOTE',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'HR',
    'OL',
    'P',
    'PRE',
    'UL',
]);

const ToolbarWrapper = ({ onLinkModal }: { onLinkModal: () => void }) => {
    const active = useActive<CodeBlockExtension>();
    const selection = useCurrentSelection();
    const visible = useDebounceBoolean(400, [selection.from, selection.to]);

    if (active.codeBlock()) {
        return null;
    }

    return (
        <FloatingToolbar className={classNames('squidex-editor-floating', { hidden: !visible })}>
            <fieldset className='squidex-editor-menu-group'>
                <CommandButtonGroup>
                    <ToggleBoldButton />
                    <ToggleItalicButton />
                    <ToggleUnderlineButton />
                    <ToggleCodeButton />
                    <LinkButtons onEdit={onLinkModal} />
                </CommandButtonGroup>
            </fieldset>
        </FloatingToolbar>
    );
};
