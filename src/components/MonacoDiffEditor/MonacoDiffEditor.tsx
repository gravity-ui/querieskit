import React, {useEffect, useRef} from 'react';
import {useThemeValue} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import type {editor} from 'monaco-editor';
// @ts-ignore Monaco's deep entrypoint does not expose its bundled declarations.
import * as monaco from 'monaco-editor/editor/editor.api';
import '../MonacoEditor/initialize';
import {MONACO_THEME_BY_UI} from '../MonacoEditor/MonacoEditorThemes';
import type {MonacoDiffEditorProps} from '../../types/monacoDiffEditor';
import {restoreHoverDelegateFactory} from './helpers/restoreHoverDelegateFactory';
import './MonacoDiffEditor.scss';

const block = cn('qp-monaco-diff-editor');

// Monaco 0.56 exposes this at runtime but omits it from its public declarations.
// Fail closed if a later version removes it: incomplete diffs must not look complete.
type DiffResultEditor = editor.IStandaloneDiffEditor & {
    getDiffComputationResult?: () => {quitEarly: boolean} | null;
};

const diffTokens: Record<string, string> = {
    'editor-background': 'base-background',
    'editorGutter-background': 'base-generic-ultralight',
    'diffEditor-insertedLineBackground': 'base-positive-light',
    'diffEditor-insertedTextBackground': 'base-positive-medium',
    'diffEditor-removedLineBackground': 'base-danger-light',
    'diffEditor-removedTextBackground': 'base-danger-medium',
    'diffEditorGutter-insertedLineBackground': 'base-positive-light',
    'diffEditorGutter-removedLineBackground': 'base-danger-light',
    'diffEditor-diagonalFill': 'line-generic',
};

export function MonacoDiffEditor({
    original,
    modified,
    language = 'plaintext',
    theme,
    mode = 'split',
    readOnly,
    onChange,
    onDiffChange,
    maxHeight = 600,
    className,
}: MonacoDiffEditorProps) {
    const themeValue = useThemeValue();
    const resolvedTheme = MONACO_THEME_BY_UI[theme ?? themeValue] ?? theme ?? themeValue;
    const isReadOnly = readOnly ?? !onChange;
    const containerRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<editor.IStandaloneDiffEditor | null>(null);
    const viewModelRef = useRef<editor.IDiffEditorViewModel | null>(null);
    const syncingRef = useRef(false);
    const callbacksRef = useRef({onChange, onDiffChange});
    callbacksRef.current = {onChange, onDiffChange};
    const heightRef = useRef(maxHeight);
    heightRef.current = Number.isFinite(maxHeight) && maxHeight > 0 ? maxHeight : 600;
    const resizeRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return undefined;
        const models: editor.IDiffEditorModel = {
            original: monaco.editor.createModel(original, language),
            modified: monaco.editor.createModel(modified, language),
        };
        const instance: editor.IStandaloneDiffEditor = monaco.editor.createDiffEditor(container, {
            theme: resolvedTheme,
            readOnly: isReadOnly,
            originalEditable: false,
            renderSideBySide: mode === 'split',
            enableSplitViewResizing: false,
            useInlineViewWhenSpaceIsLimited: false,
            automaticLayout: true,
            ignoreTrimWhitespace: false,
            renderMarginRevertIcon: !isReadOnly,
            glyphMargin: true,
            renderGutterMenu: !isReadOnly && mode === 'unified',
            renderOverviewRuler: false,
            minimap: {enabled: false},
            scrollBeyondLastLine: false,
            renderLineHighlight: 'none',
            padding: {top: 8, bottom: 8},
        });
        restoreHoverDelegateFactory();
        editorRef.current = instance;
        // Own the view model explicitly so pending worker computations are cancelled
        // before either text model is released, including during StrictMode cleanup.
        viewModelRef.current = instance.createViewModel(models);
        instance.setModel(viewModelRef.current);

        // Apply tokens directly to both Monaco roots: theme variables are defined there,
        // so inherited wrapper variables would lose to Monaco's generated theme rules.
        for (const node of [
            instance.getOriginalEditor().getDomNode(),
            instance.getModifiedEditor().getDomNode(),
            instance.getContainerDomNode(),
        ]) {
            for (const [token, gravityToken] of Object.entries(diffTokens)) {
                node?.style.setProperty(`--vscode-${token}`, `var(--g-color-${gravityToken})`);
            }
        }

        let frame = 0;
        const resize = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const contentHeight = Math.max(
                    instance.getOriginalEditor().getContentHeight(),
                    instance.getModifiedEditor().getContentHeight(),
                );
                const height = Math.min(heightRef.current, Math.max(120, contentHeight));
                if (container.style.height !== `${height}px`)
                    container.style.height = `${height}px`;
                instance.layout();
            });
        };
        resizeRef.current = resize;
        callbacksRef.current.onDiffChange?.(null);
        const subscriptions = [
            models.original.onDidChangeContent(() => callbacksRef.current.onDiffChange?.(null)),
            models.modified.onDidChangeContent(() => {
                callbacksRef.current.onDiffChange?.(null);
                if (!syncingRef.current)
                    callbacksRef.current.onChange?.(models.modified.getValue());
            }),
            instance.getOriginalEditor().onDidContentSizeChange(resize),
            instance.getModifiedEditor().onDidContentSizeChange(resize),
            instance.onDidUpdateDiff(() => {
                const result = (instance as DiffResultEditor).getDiffComputationResult?.();
                const changes = instance.getLineChanges();
                callbacksRef.current.onDiffChange?.(
                    !result || result.quitEarly || !changes
                        ? null
                        : changes.reduce(
                              (stats, change) => ({
                                  added:
                                      stats.added +
                                      (change.modifiedEndLineNumber === 0
                                          ? 0
                                          : change.modifiedEndLineNumber -
                                            change.modifiedStartLineNumber +
                                            1),
                                  removed:
                                      stats.removed +
                                      (change.originalEndLineNumber === 0
                                          ? 0
                                          : change.originalEndLineNumber -
                                            change.originalStartLineNumber +
                                            1),
                              }),
                              {added: 0, removed: 0},
                          ),
                );
                resize();
            }),
        ];
        resize();
        return () => {
            cancelAnimationFrame(frame);
            resizeRef.current = null;
            subscriptions.forEach((subscription) => subscription.dispose());
            // Detach both models while the diff editor's reactive consumers are still alive.
            instance.setModel(null);
            instance.dispose();
            viewModelRef.current?.dispose();
            models.original.dispose();
            models.modified.dispose();
            editorRef.current = null;
            viewModelRef.current = null;
        };
        // Models and the editor live for the lifetime of the component.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        editorRef.current?.updateOptions({
            readOnly: isReadOnly,
            renderMarginRevertIcon: !isReadOnly,
            renderGutterMenu: !isReadOnly && mode === 'unified',
            renderSideBySide: mode === 'split',
        });
        resizeRef.current?.();
    }, [isReadOnly, mode, maxHeight]);

    useEffect(() => {
        const instance = editorRef.current;
        const viewModel = viewModelRef.current;
        if (!instance || !viewModel) return;
        const models = viewModel.model;
        const originalChanged = models.original.getValue() !== original;
        const modifiedChanged = models.modified.getValue() !== modified;
        if (!originalChanged && !modifiedChanged) return;

        syncingRef.current = true;
        try {
            if (originalChanged) models.original.setValue(original);
            if (modifiedChanged && isReadOnly) {
                // Monaco rejects executeEdits in read-only mode.
                models.modified.setValue(modified);
            } else if (modifiedChanged) {
                const modifiedEditor = instance.getModifiedEditor();
                modifiedEditor.pushUndoStop();
                modifiedEditor.executeEdits('external-value', [
                    {range: models.modified.getFullModelRange(), text: modified},
                ]);
                modifiedEditor.pushUndoStop();
            }
            // Cancel pending diffs before stale line ranges can reach the new text.
            // Keep the text models and their undo history across version changes.
            const next = instance.createViewModel(models);
            instance.setModel(next);
            viewModelRef.current = next;
            viewModel.dispose();
        } finally {
            syncingRef.current = false;
        }
    }, [original, modified, isReadOnly]);

    useEffect(() => {
        const models = viewModelRef.current?.model;
        if (!models) return;
        monaco.editor.setModelLanguage(models.original, language);
        monaco.editor.setModelLanguage(models.modified, language);
    }, [language]);

    useEffect(() => {
        monaco.editor.setTheme(resolvedTheme);
    }, [resolvedTheme]);

    return <div ref={containerRef} className={block(null, className)} />;
}
