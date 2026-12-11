import {
  CSSProperties,
  DetailedHTMLProps,
  HTMLAttributes,
  ReactElement,
} from "react";
import { MutableRefObject } from "react";
import {
  ALERT_MESSAGE_DIALOG_CLASSES,
  ARROW_TOOL_ID,
  BOTTOM_BAR_CONTAINER_CLASSES,
  BOTTOM_TOOL_BUTTON_CLASSES,
  CIRCLE_TOOL_ID,
  CLEAR_ALL_BUTTON_CLASSES,
  DIAMOND_TOOL_ID,
  ERASE_TOOL_ID,
  FREE_DRAW_TOOL_ID,
  MENU_BUTTON_CLASSES,
  MENU_CONTAINER_CLASSES,
  SELECT_TOOL_ID,
  SQUARE_TOOL_ID,
  STRAIGHT_LINE_TOOL_ID,
  TEXT_AREA_TOOL_ID,
  TOOL_ICON_WRAPPER_CLASSES,
  TOP_BAR_CONTAINER_CLASSES,
} from "./constants";
import { StylesValue } from "./Styles/types";
import { BoxSize } from "./utils";

export type ReactChild =
  | React.ReactNode
  | React.ReactElement
  | ReactElement<any, any>;
export type LayoutAbsolute = {
  width: number | string;
  height: number | string;
};

export type LayoutOption = "default" | LayoutAbsolute | "fit";

export type OnResizeContext = {
  viewContainer: HTMLDivElement;
  previousPoint: Point;
  newPoint: Point;
  shouldPreserveAspectRatio: boolean;
};
export type DrawingDataMap = Map<string, DrawingData>;

export type CapturedEvent = MouseEvent | TouchEvent | null;

// store event listeners in custom state so that can be refered to later
export type EventHandler = {
  ele: HTMLElement;
  eventName: keyof HTMLElementEventMap;
  fn: (...args: any) => void;
};

export type SelectToolCustomState = {
  selectedIds: string[];
  handlers: {
    [objectId: string]: EventHandler[];
  };
  prevPoint: Point | null;
};

export type EraseToolCustomState = {
  deletedObjects: Map<string, DrawingData>;
};

export type OtherToolState = {
  [key: string]: any;
};

export interface CustomState {
  [SELECT_TOOL_ID]: SelectToolCustomState;
  // [FREE_DRAW_TOOL_ID]?: FRE
  [ERASE_TOOL_ID]: EraseToolCustomState;
  [tool_id: string]: OtherToolState;
}

export interface ToolPropertiesMap {
  lineWidth: string;
  zIndex: string;
  color: string;
  fontSize: string;
  background: string;
  opacity: string;
  [id: string]: string;
}

export type ReactDrawContext = {
  viewContainer: HTMLDivElement;
  objectsMap: DrawingDataMap;
  lastEvent: CapturedEvent;
  prevMousePosition: MutableRefObject<Point | null>;
  drawingTools: DrawingTools[];
  fullState: CustomState;
  undoStack: ActionObject[];
  redoStack: ActionObject[];
  shouldKeepHistory: boolean;
  shouldSelectAfterCreate: boolean;
  shouldCornerResizePreserveRatio: boolean;
  globalStyles: ToolPropertiesMap;
  selectDrawingTool: (tool: DrawingTools) => void;
  selectObject: (object: DrawingData) => void;
  objectChanges: ObjectChanges;
};

/**
 * add: the object was created, duplicated or brought back by undo/redo
 * delete: the object was removed. it is still given in the event's objects.
 * text: the text inside of the object changed
 * style: one of the object's styles changed (color, lineWidth, opacity...)
 * layer: the object's z-index changed. moving an object back or forward also
 *   changes the z-index of the objects around it, so those are included.
 */
export type ObjectChangeType =
  | "add"
  | "delete"
  | "text"
  | "style"
  | "rotate"
  | "resize"
  | "move"
  | "layer";
/**
 * Sent when an edit is finished (ei: on mouse up after a drag, not while
 * dragging). objects has every object that changed in this way.
 * An edit that changes objects in more than one way sends one event per type.
 * type can also be one that a tool added with getChangeSnapshot.
 */
export type ObjectChangeEvent = {
  // (string & {}) instead of string so that editors still suggest the built in types.
  type: ObjectChangeType | (string & {});
  objects: DrawingData[];
};
export type ObjectChangeListener = (event: ObjectChangeEvent) => void;
export type ObjectChanges = {
  /** returns a function that removes the listener. */
  subscribe: (listener: ObjectChangeListener) => () => void;
  /**
   * Tells the listeners what changed since the last time this was called.
   * Does nothing if no object changed, so it is always safe to call.
   * ReactDraw calls this after a tool or action is done. Only call it yourself
   * after changing objects somewhere ReactDraw can't see, like in your own
   * window event listeners or after an await.
   */
  alert: () => void;
  /** Takes the objects as they are now as the starting point, without telling the listeners. */
  reset: () => void;
};
export type UpdateStyleHandler = (
  data: DrawingData,
  value: string,
  ctx: ReactDrawContext,
) => ActionObject | undefined;
export type UndoHandler = (
  action: ActionObject,
  ctx: ReactDrawContext,
) => ActionObject;
export type ToolStylesMap = Map<string, ToolPropertiesMap>;
export type StringObject = { [key: string]: string };

export type ViewPosition = "top" | "bottom";
export type BaseTool = {
  id: string;
  tooltip?: string;
  icon?: ReactElement<any, any>;
  postition?: {
    order?: number;
    view: ViewPosition;
  };
  onPickTool?: (ctx: ReactDrawContext) => void;
  onUnPickTool?: (ctx: ReactDrawContext) => void;
};

export function isDrawingTool(tool: BaseTool): tool is DrawingTools {
  return (tool as DrawingTools).onDrawStart !== undefined;
}
export function isActionTool(tool: BaseTool): tool is ActionTools {
  return (tool as ActionTools).getDisplayMode !== undefined;
}
/**
 * icon: the icon to be displayed in the top bar tools
 * id: required so that react draw can identify objects created by this id.
 * cursor: sets the the cursor of the mouse while over the viewContainer
 * ----
 */
export type DrawingTools = BaseTool & {
  setupCustomState?: (state: CustomState) => any;
  onDrawStart: (data: DrawingData, ctx: ReactDrawContext) => void;
  onDrawing: (data: DrawingData, ctx: ReactDrawContext) => void;
  onDrawEnd: (data: DrawingData, ctx: ReactDrawContext) => void;
  doResize?: (data: DrawingData, ctx: OnResizeContext) => void;
  onResize: (data: DrawingData, ctx: OnResizeContext) => void;
  onSelect?: (data: DrawingData, ctx: ReactDrawContext) => void;
  onAfterUpdate?: (data: DrawingData, ctx: ReactDrawContext) => void;
  onUnSelect?: (data: DrawingData, ctx: ReactDrawContext) => void;
  onDeleteObject?: (data: DrawingData, ctx: ReactDrawContext) => void;
  onKeyPress?: (event: KeyboardEvent, ctx: ReactDrawContext) => void;
  onUnMount?: (ctx: ReactDrawContext) => void;
  //   onUndo?: (action: ActionObject, ctx: ReactDrawContext) => ActionObject;
  //   onRedo?: (action: ActionObject, ctx: ReactDrawContext) => ActionObject;
  onDuplicate?: (newData: DrawingData, ctx: ReactDrawContext) => DrawingData;
  /**
   * Only needed if the tool changes its objects in a way that
   * onDrawingObjectChange does not see on its own, ei: a value in customData
   * or what is inside of the element. Each key is a type of change and is sent
   * as the event's type when its value is not the same (===) as it was after
   * the previous edit, so give strings, numbers or booleans and the same keys
   * every time. ei: (data) => ({ locked: data.customData.get("locked") })
   * These are checked before the built in types.
   */
  getChangeSnapshot?: (data: DrawingData) => { [changeType: string]: unknown };
  undoHandlers?: {
    [action: ActionKey]: UndoHandler;
  };
  redoHandlers?: {
    [action: ActionKey]: UndoHandler;
  };
  styleHandlers?: {
    [key: keyof ToolPropertiesMap]: UpdateStyleHandler;
  };
  cursor?: string;
  /**
   * Returns a function that removes the callback. Tools of your own may
   * return nothing.
   */
  subscribe?: (callback: (event: string) => void) => (() => void) | void;
  localState?: { [key: string]: any };
};

export type ActionTools = BaseTool & {
  getDisplayMode: (ctx: ReactDrawContext) => DisplayMode;
  handleContext: (ctx: ReactDrawContext) => void;
  onUndo?: (action: ActionObject, ctx: ReactDrawContext) => ActionObject;
  onRedo?: (action: ActionObject, ctx: ReactDrawContext) => ActionObject;
};

export type ActionType =
  | "top-bar-tool"
  | "bottom-bar-tool"
  | "menu-tool"
  | "batch";
export type ActionKey =
  | "color"
  | "delete"
  | "create"
  | string
  | "drag"
  | "resize"
  | "rotate"
  | "input";
export type ActionObject = {
  toolType: ActionType;
  toolId: string;
  objectId: string;
  action: ActionKey;
  data: any;
};

export type Point = [number, number];
export type RectBounds = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};
export type DrawingContainer = {
  div: HTMLDivElement;
  id: string;
};
export type DrawingData = {
  id: string;
  containerDiv: HTMLDivElement;
  coords: Point[];
  element: HTMLElement | SVGSVGElement | null;
  style: ToolPropertiesMap;
  toolId: string;
  customData: Map<string, any>;
};

export type DisplayMode = "disabled" | "hide" | "show";

type StyleToolComponentProps = {
  handleContext: (ctx: ReactDrawContext) => void;
};

export type MenuStyleTools = {
  [key: string]: (props: StyleToolComponentProps) => ReactElement<any, any>;
};

// export type

export type BottomToolDisplayMap = Map<string, DisplayMode>;
export type UpdateStyleFn = (
  key: keyof ToolPropertiesMap,
  value: string,
) => (ActionObject | undefined)[];

export type StyleComponentProps = {
  onUpdate: (key: keyof ToolPropertiesMap, value: string) => void;
  styleKey: string;
  styleValue: string;
};
export type StyleComponent = (
  props: StyleComponentProps
) => ReactElement<any, any>;
export type StyleComponents = {
  [key: keyof ToolPropertiesMap]: {
    order: number;
    component: StyleComponent;
  };
};

export type MenuComponent = (props: {
  getContext: () => ReactDrawContext;
}) => ReactElement<any, any>;

export type ReactDrawInnerProps = {
  children?: ReactChild;
  layout?: LayoutOption;
  drawingTools: DrawingTools[];
  hideTopBar?: boolean;
  actionTools: ActionTools[];
  hideBottomBar?: boolean;
  shouldKeepHistory?: boolean;
  shouldSelectAfterCreate?: boolean;
  id: string;
  styleComponents?: StyleComponents;
  menuComponents?: MenuComponent[];
  isResponsive?: boolean;
  shouldCornerResizePreserveRatio?: boolean;
  onLoad?: (ctx: ReactDrawContext) => void;
  contextGetter?: (ctxGetter: () => ReactDrawContext) => void;
  onDrawingObjectChange?: ObjectChangeListener;
  /**
   * How long to wait (in ms) after code outside of ReactDraw last asked for
   * the context (contextGetter, menu components) before checking if it changed
   * any objects. Default 100. Only for that check, edits made with the tools
   * are sent as soon as they are finished.
   */
  objectChangeDebounceMs?: number;
};

export type StylesObject = {
  [BOTTOM_BAR_CONTAINER_CLASSES]?: StylesValue;
  [TOOL_ICON_WRAPPER_CLASSES]?: StylesValue;
  [CLEAR_ALL_BUTTON_CLASSES]?: StylesValue;
  [ALERT_MESSAGE_DIALOG_CLASSES]?: StylesValue;
  [BOTTOM_TOOL_BUTTON_CLASSES]?: StylesValue;
  [MENU_BUTTON_CLASSES]?: StylesValue;
  [MENU_CONTAINER_CLASSES]?: StylesValue;
  [MENU_BUTTON_CLASSES]?: StylesValue;
  [other: string]: StylesValue | undefined;
};
export type ClassNamesObject = {
  [BOTTOM_BAR_CONTAINER_CLASSES]?: string;
  [TOP_BAR_CONTAINER_CLASSES]?: string;
  [TOOL_ICON_WRAPPER_CLASSES]?: string;
  [CLEAR_ALL_BUTTON_CLASSES]?: string;
  [ALERT_MESSAGE_DIALOG_CLASSES]?: string;
  [BOTTOM_TOOL_BUTTON_CLASSES]?: string;
  [MENU_BUTTON_CLASSES]?: string;
  [MENU_CONTAINER_CLASSES]?: string;
  [MENU_BUTTON_CLASSES]?: string;
  [other: string]: string | undefined;
};
export type StylesProviderProps = {
  styles?: StylesObject;
  classNames?: ClassNamesObject;
};
export type CSSProps = DetailedHTMLProps<
  HTMLAttributes<HTMLDivElement>,
  HTMLDivElement
>;
export type ReactDrawProps =
  & StylesProviderProps
  & ReactDrawInnerProps
  & { style?: CSSProperties | undefined };

export type PartialCSS = Partial<CSSStyleDeclaration>;
export type SelectMode =
  | "drag"
  | "rotate"
  | "resize-nw"
  | "resize-ne"
  | "resize-se"
  | "resize-sw";

type Enumerate<N extends number, Acc extends number[] = []> =
  Acc["length"] extends N ? Acc[number] : Enumerate<N, [...Acc, Acc["length"]]>;

export type IntRange<F extends number, T extends number> = Exclude<
  Enumerate<T>,
  Enumerate<F>
>;

export type HTMLEvent = keyof HTMLElementEventMap;

export type IntermediateStringableObject = {
  toolId: string;
  [key: string]: any;
};

/**
 * Serializer function should take a DrawingData object and transform it
 * into another form which can be stringified and parsed later
 */
export type SerializerFunction = (
  obj: DrawingData,
) => IntermediateStringableObject;

export type Serializers = {
  [ARROW_TOOL_ID]?: SerializerFunction;
  [CIRCLE_TOOL_ID]?: SerializerFunction;
  [DIAMOND_TOOL_ID]?: SerializerFunction;
  [FREE_DRAW_TOOL_ID]?: SerializerFunction;
  [SQUARE_TOOL_ID]?: SerializerFunction;
  [STRAIGHT_LINE_TOOL_ID]?: SerializerFunction;
  [TEXT_AREA_TOOL_ID]?: SerializerFunction;
  [key: string]: SerializerFunction | undefined;
};

export type DeserializerFunction = (
  obj: IntermediateStringableObject,
  ctx: ReactDrawContext,
  shouldAddToCanvas: boolean,
) => DrawingData;

export type Deserializers = {
  [ARROW_TOOL_ID]?: DeserializerFunction;
  [CIRCLE_TOOL_ID]?: DeserializerFunction;
  [DIAMOND_TOOL_ID]?: DeserializerFunction;
  [FREE_DRAW_TOOL_ID]?: DeserializerFunction;
  [SQUARE_TOOL_ID]?: DeserializerFunction;
  [STRAIGHT_LINE_TOOL_ID]?: DeserializerFunction;
  [TEXT_AREA_TOOL_ID]?: DeserializerFunction;
  [key: string]: DeserializerFunction | undefined;
};

export type ContainerState = {
  bbox: BoxSize;
  rotation: number;
  scale: null | { x: string; y: string };
  other: { [key: string]: any };
};
