import type {EditorCommand, QueryEditorShortcuts} from './editorCommands';
import type {ReactNode, Ref} from 'react';
import type {IconProps} from '@gravity-ui/uikit';
import type {AttachItem, AttachmentsProps} from './attachments';
import type {MonacoEditorConfig, MonacoEditorIntegrationProps} from './monacoEditor';
import type {
    QuerySettingsCustomFieldsContext,
    QuerySettingsProps,
    QuerySettingsSectionsProps,
} from './querySettings';
import type {QueryParametersProps} from './queryParameters';
import type {QueryShareProps} from './queryShare';

export type QueryEditorPanel = 'settings' | 'attachments' | 'parameters' | null;

type SelectorOption = {id: string; title: string; disabled?: boolean};

export type QueryEditorCluster = SelectorOption;

export type QueryEditorEngineSettingsContext<
    TCustom extends object = Record<string, unknown>,
    TValue = string,
> = QuerySettingsCustomFieldsContext<TCustom, TValue> & {
    engineId: string;
    clusterId?: string;
};

export type QueryEditorEngine<
    TCustom extends object = Record<string, unknown>,
    TValue = string,
> = SelectorOption & {
    /** Registered Monaco language ID, e.g. yql or clickhouse. */
    language: string;
    /** Fields rendered after Query name when the built-in settings form is used. */
    renderSettingsFields?: (
        context: QueryEditorEngineSettingsContext<TCustom, TValue>,
    ) => ReactNode;
    /** Engine-specific sections rendered after Attributes in the built-in settings form. */
    renderSettingsSections?: (
        context: QueryEditorEngineSettingsContext<TCustom, TValue>,
    ) => ReactNode;
};

export type QueryEditorActionState = {disabled?: boolean; loading?: boolean};

export type QueryEditorMenuAction = {
    id: string;
    title: string;
    onClick: () => void;
    disabled?: boolean;
};

export type QueryEditorToolbarAction = QueryEditorMenuAction & {
    icon: IconProps['data'];
    loading?: boolean;
};

export type QueryEditorOptions = Omit<
    MonacoEditorConfig,
    'model' | 'value' | 'language' | 'theme' | 'readOnly' | 'automaticLayout'
>;

type ClusterSelection =
    | {
          clusterSelector?: undefined;
          clusters: QueryEditorCluster[];
          onClusterChange: (id: string) => void;
      }
    | {
          /** Replaces the built-in cluster selector. The application owns selection. */
          clusterSelector: Exclude<ReactNode, undefined>;
          clusters?: QueryEditorCluster[];
          onClusterChange?: (id: string) => void;
      };

type ToolbarActionsView = 'icons' | 'icons-with-text';

export type QueryEditorToolbarResponsive = {
    /** Minimum toolbar widths in CSS pixels. Defaults to 1200, 1080 and 560. */
    breakpoints?: {expanded?: number; labeled?: number; selectors?: number};
    /** Minimum width mode for each action ID. Use menu for permanent overflow. */
    visibility?: Record<string, 'always' | 'expanded' | 'labeled' | 'menu'>;
    /** Replaces the selector group in the narrowest layout. */
    renderCompactSelectors?: (selectors: ReactNode) => ReactNode;
};

export type QueryEditorToolbarActionId =
    'run' | 'stop' | 'format' | 'validate' | 'share' | 'save' | NonNullable<QueryEditorPanel>;

export type QueryEditorToolbarActionOverride = {
    title?: string;
    icon?: IconProps['data'];
    indicator?: ReactNode;
    /** Replaces just the inline control. Menu entries use the action metadata. */
    renderButton?: (button: ReactNode) => ReactNode;
};

type ToolbarControls = ClusterSelection & {
    /** Opt into container-based layout. */
    responsive?: boolean | QueryEditorToolbarResponsive;
    actionOverrides?: Partial<Record<QueryEditorToolbarActionId, QueryEditorToolbarActionOverride>>;
    clusterId?: string;
    engineId?: string;
    onEngineChange: (id: string) => void;
    /** Appears immediately after the built-in engine selector. */
    afterEngineSelector?: ReactNode;
    /** Replaces all actions after the divider, including rightActions and panel buttons. */
    rightActionsSlot?: ReactNode;
    onRun: () => void;
    /** Replaces the Run button while the application can stop the current query. */
    onStop?: () => void;
    onFormat?: () => void;
    onValidate?: () => void;
    /** Omit built-in actions from the toolbar. External editor commands are unaffected. */
    hiddenActions?: Array<'run' | 'format' | 'validate'>;
    /** Hide the toolbar buttons for these panels. QueryEditor also unmounts the panels. */
    hiddenPanels?: Array<Exclude<QueryEditorPanel, null>>;
    actionStates?: Partial<Record<'run' | 'format' | 'validate', QueryEditorActionState>>;
    /** Run or Stop, Format, Validate and extra primary actions default to icons with text. */
    primaryActionsView?: ToolbarActionsView;
    /** Show these buttons after the built-in actions and before the More menu. */
    extraPrimaryActions?: QueryEditorToolbarAction[];
    additionalActions?: QueryEditorMenuAction[];
    /** Share, Save, custom right actions and panel buttons default to icons only. */
    rightActionsView?: ToolbarActionsView;
    /** Lay out the selectors and right actions (or rightActionsSlot) after the primary group. */
    renderControls?: (selectors: ReactNode, rightActions: ReactNode) => ReactNode;
    rightActions?: QueryEditorToolbarAction[];
    /** Enables the built-in Save / Save as menu. The application owns persistence. */
    saveProps?: QueryEditorActionState & {
        onSave: () => void;
        onSaveAs: () => void;
    };
};

export type QueryEditorToolbarProps = ToolbarControls & {
    engines: SelectorOption[];
    /** Supply panel bindings to show the built-in panel buttons in a standalone toolbar. */
    panels?: {
        activePanel: QueryEditorPanel;
        attachmentsId: string;
        settingsId: string;
        parametersId: string;
        onPanelToggle: (panel: Exclude<QueryEditorPanel, null>) => void;
    };
    onShareClick?: () => void;
    shareButtonRef?: Ref<HTMLButtonElement>;
    shareOpen?: boolean;
};

export type QueryEditorProps<
    TCustom extends object = Record<string, unknown>,
    TAttachment extends AttachItem = AttachItem,
    TValue = string,
> = MonacoEditorIntegrationProps &
    ToolbarControls & {
        value: string;
        onChange: (value: string) => void;
        engines: QueryEditorEngine<TCustom, TValue>[];
        /** Whether this editor may execute its commands. Defaults to true. */
        active?: boolean;
        /** Opt-in bindings for existing toolbar actions. No bindings are installed by default. */
        shortcuts?: QueryEditorShortcuts;
        commands?: EditorCommand[];
        /** Enables the built-in share action. The editor manages popup visibility and anchoring. */
        shareProps?: Omit<QueryShareProps, 'open' | 'onClose' | 'anchorElement'>;
        onCodeAssistantClick?: () => void;
        readOnly?: boolean;
        editorOptions?: QueryEditorOptions;
        /** Controlled active panel; null closes all panels. Omit to manage it internally. */
        activePanel?: QueryEditorPanel;
        /** Initial uncontrolled panel. Defaults to null (closed). */
        defaultActivePanel?: QueryEditorPanel;
        onActivePanelChange?: (panel: QueryEditorPanel) => void;
        /** Controlled preferred width in pixels; constrained to available space. */
        panelWidth?: number;
        /** Initial uncontrolled width. Defaults to 320px. */
        defaultPanelWidth?: number;
        onPanelWidthChange?: (width: number) => void;
        /** The parent supplies a bounded height through its layout or this class. */
        className?: string;
    } & (
        | {
              /** Full custom content below the Settings heading; excludes the built-in form. */
              settings?: ReactNode;
              settingsProps?: never;
          }
        | {
              settings?: never;
              /** Built-in controlled form. Engine fields precede renderCustomFields from these props. */
              settingsProps:
                  QuerySettingsProps<TCustom, TValue> | QuerySettingsSectionsProps<TValue>;
          }
    ) &
    (
        | {
              /** Custom content below the Attachments heading; excludes the built-in module. */
              attachments?: ReactNode;
              attachmentsProps?: never;
          }
        | {
              attachments?: never;
              /** Forwarded to Attachments, including both lists and their change callback. */
              attachmentsProps: AttachmentsProps<TAttachment>;
          }
    ) &
    (
        | {
              /** Custom content below the Parameters heading; excludes the built-in module. */
              parameters?: ReactNode;
              parametersProps?: never;
          }
        | {
              parameters?: never;
              /** Controlled parameters form. The editor owns the panel heading and close action. */
              parametersProps: Omit<
                  QueryParametersProps,
                  'onClose' | 'expanded' | 'onExpandedChange'
              >;
          }
    );
