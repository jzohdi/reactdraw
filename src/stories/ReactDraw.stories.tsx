import React, { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  circleTool,
  squareTool,
  selectTool,
  freeDrawTool,
  diamondTool,
  straightLineTool,
  textAreaTool,
  eraseTool,
  undoTool,
  redoTool,
  trashTool,
  duplicateTool,
  bringBackTool,
  bringForwardTool,
  ColorStyle,
  BackgroundStyle,
  LineWidthStyle,
  OpacityStyle,
  arrowTool,
  ClearAllButton,
  FontSizeStyle,
  COLORS,
  serializeFreeDraw,
  deserializeFreeDraw,
  serializeObjects,
  deserializeData,
  useStyles,
  serializeSquare,
  deserializeSquare,
  serializeCircle,
  deserializeCircle,
  serializeDiamond,
  deserializeDiamond,
  serializeLine,
  deserializeLine,
  serializeText,
  deserializeTextArea,
  serializeArrow,
  deserializeArrow,
  getViewCenterPoint,
  createCircle,
  createImage,
  selectAll,
  duplicateSelectedObjects,
  bringSelectedBack,
  moveSelectedForward,
  deletedSelected,
  getSelectedObjects,
  createText,
  updateSelectedObjectsStyle,
  ReactDraw,
} from "../index";
import type {
  ActionTools,
  DrawingTools,
  MenuComponent,
  ObjectChangeEvent,
  ReactDrawContext,
  ReactDrawProps,
  Serializers,
  Deserializers,
  ToolPropertiesMap,
} from "../types";
import type { SelectTool } from "../index";
import { CheckCircleIcon, DownloadIcon } from "@jzohdi/jsx-icons";

const meta: Meta<typeof ReactDraw> = {
  title: "ReactDraw",
  component: ReactDraw,
  argTypes: {
    layout: { control: "select", options: ["default", "fit"] },
    hideTopBar: { control: "boolean" },
    hideBottomBar: { control: "boolean" },
    shouldKeepHistory: { control: "boolean" },
    shouldSelectAfterCreate: { control: "boolean" },
    isResponsive: { control: "boolean" },
    shouldCornerResizePreserveRatio: { control: "boolean" },
    objectChangeDebounceMs: { control: "number" },
    id: { control: "text" },
  },
};
export default meta;

const drawingTools: DrawingTools[] = [
  selectTool,
  freeDrawTool,
  squareTool,
  circleTool,
  diamondTool,
  straightLineTool,
  textAreaTool,
  arrowTool,
  eraseTool,
];

const actionTools: ActionTools[] = [
  undoTool,
  redoTool,
  trashTool,
  duplicateTool,
  bringBackTool,
  bringForwardTool,
];

export const Playground: StoryObj<typeof ReactDraw> = {
  args: {
    drawingTools,
    actionTools,
    shouldSelectAfterCreate: true,
    isResponsive: false,
    shouldCornerResizePreserveRatio: false,
    styleComponents: {
      color: { order: 3, component: ColorStyle },
      background: { order: 4, component: BackgroundStyle },
      lineWidth: { order: 1, component: LineWidthStyle },
      opacity: { order: 0, component: OpacityStyle },
      fontSize: { order: 2, component: FontSizeStyle },
    },
    menuComponents: [ClearAllButton],
  },
};

/**
 * With `shouldDragOnPress` on the select tool, pressing on an unselected object
 * selects it and drags it in one gesture. Pressing on empty canvas still draws
 * a selection box. This story passes a copy of selectTool, so the option
 * applies to this canvas only.
 */
const dragOnPressSelectTool: SelectTool = {
  ...selectTool,
  shouldDragOnPress: true,
};

export const DragOnPress: StoryObj<typeof ReactDraw> = {
  args: {
    drawingTools: [dragOnPressSelectTool, squareTool, circleTool],
    actionTools: [undoTool, redoTool],
    onLoad: (ctx: ReactDrawContext) => {
      const [x, y] = getViewCenterPoint(ctx);
      createCircle(ctx, {
        pointA: [x - 170, y - 50],
        pointB: [x - 70, y + 50],
        toolId: circleTool.id,
      });
      createCircle(ctx, {
        pointA: [x + 70, y - 50],
        pointB: [x + 170, y + 50],
        toolId: circleTool.id,
      });
    },
  },
};

/**
 * `onDrawingObjectChange` is called when an edit is finished, with the type of
 * change and every object that changed. Draw, drag, resize, undo or delete
 * something to see the events it sends.
 */
function ObjectChangesWrapper(args: ReactDrawProps) {
  const [events, setEvents] = useState<string[]>([]);

  const handleObjectChange = (event: ObjectChangeEvent) => {
    const ids = event.objects.map((o) => o.containerDiv.id).join(", ");
    setEvents((prev) => [`${event.type}: ${ids}`, ...prev].slice(0, 15));
  };

  return (
    <div style={{ display: "flex", gap: 10 }}>
      <ReactDraw {...args} onDrawingObjectChange={handleObjectChange} />
      <div style={{ width: 300, fontFamily: "monospace", fontSize: 12 }}>
        <div>Latest object changes:</div>
        <ol id="object-changes" style={{ paddingLeft: 20 }}>
          {events.map((event, i) => (
            <li key={events.length - i}>{event}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export const ObjectChanges: StoryObj<typeof ReactDraw> = {
  render: (args) => <ObjectChangesWrapper {...args} />,
  args: {
    ...Playground.args,
    // what is put on the canvas in onLoad is the starting point, so no event is sent for it.
    onLoad: (ctx: ReactDrawContext) => {
      const [x, y] = getViewCenterPoint(ctx);
      createCircle(ctx, {
        pointA: [x - 50, y - 50],
        pointB: [x + 50, y + 50],
        toolId: circleTool.id,
      });
    },
  },
};

/**
 * A tool of your own can add a type of change with `getChangeSnapshot`. The
 * checkbox tool keeps `checked` in customData, which is not one of the things
 * that are compared by default. Draw a checkbox with the first tool, then
 * press the check button in the bottom bar to see a `checked` event.
 */
const checkboxTool: DrawingTools = {
  ...squareTool,
  id: "checkbox-tool",
  tooltip: "Checkbox tool",
  icon: <CheckCircleIcon />,
  getChangeSnapshot: (data) => ({
    checked: data.customData.get("checked") ?? false,
  }),
};

// ReactDraw compares the objects after every action tool, so this does not
// call ctx.objectChanges.alert() or say what it changed.
const checkTool: ActionTools = {
  id: "check-tool",
  tooltip: "Check or uncheck",
  icon: <CheckCircleIcon />,
  getDisplayMode: (ctx) =>
    getSelectedObjects(ctx).some((o) => o.toolId === checkboxTool.id)
      ? "show"
      : "disabled",
  handleContext(ctx) {
    for (const data of getSelectedObjects(ctx)) {
      if (data.toolId !== checkboxTool.id || !data.element) {
        continue;
      }
      const checked = !data.customData.get("checked");
      data.customData.set("checked", checked);
      data.element.style.backgroundColor = checked ? "#7bc67b" : "transparent";
    }
  },
};

export const ObjectChangesCustomTool: StoryObj<typeof ReactDraw> = {
  render: (args) => <ObjectChangesWrapper {...args} />,
  args: {
    ...Playground.args,
    drawingTools: [selectTool, checkboxTool, squareTool, circleTool],
    actionTools: [checkTool, undoTool, redoTool, trashTool],
  },
};

export const FreeDrawOnly: StoryObj<typeof ReactDraw> = {
  args: {
    drawingTools: [freeDrawTool],
    hideTopBar: true,
    hideBottomBar: true,
    shouldSelectAfterCreate: false,
    shouldKeepHistory: false,
  },
};

const serializers: Serializers = {
  [freeDrawTool.id]: serializeFreeDraw,
  [squareTool.id]: serializeSquare,
  [circleTool.id]: serializeCircle,
  [diamondTool.id]: serializeDiamond,
  [straightLineTool.id]: serializeLine,
  [textAreaTool.id]: serializeText,
  [arrowTool.id]: serializeArrow,
};

const deserializers: Deserializers = {
  [freeDrawTool.id]: deserializeFreeDraw,
  [squareTool.id]: deserializeSquare,
  [circleTool.id]: deserializeCircle,
  [diamondTool.id]: deserializeDiamond,
  [straightLineTool.id]: deserializeLine,
  [textAreaTool.id]: deserializeTextArea,
  [arrowTool.id]: deserializeArrow,
};

const inputId = "save-canvas-button";

const SaveCanvas: MenuComponent = ({ getContext }) => {
  const classes = useStyles("saveCanvasComponent");
  const ref = useRef<HTMLButtonElement>(null);
  const handleSaveCanvas = () => {
    const ctx = getContext();
    const data = serializeObjects(serializers, ctx);
    if (window) window.localStorage.setItem("react-draw-saved-data", data);
  };
  return (
    <button
      className={classes}
      id={inputId}
      onClick={handleSaveCanvas}
      ref={ref}
    >
      <div style={{ padding: "0px 5px", height: 15 }}>
        <DownloadIcon height={15} width={20} />
      </div>
      <label
        htmlFor={inputId}
        style={{ padding: "0px 10px", pointerEvents: "none" }}
      >
        Save Canvas
      </label>
    </button>
  );
};

export const SaveAndLoadJson: StoryObj<typeof ReactDraw> = {
  args: {
    drawingTools,
    shouldSelectAfterCreate: true,
    menuComponents: [SaveCanvas, ClearAllButton],
    shouldKeepHistory: false,
    onLoad(ctx) {
      const savedData = localStorage.getItem("react-draw-saved-data");
      if (savedData) deserializeData(savedData, deserializers, ctx);
    },
    styleComponents: {
      color: { order: 3, component: ColorStyle },
      background: { order: 4, component: BackgroundStyle },
      lineWidth: { order: 1, component: LineWidthStyle },
      opacity: { order: 0, component: OpacityStyle },
      fontSize: { order: 2, component: FontSizeStyle },
    },
    styles: {
      saveCanvasComponent: {
        width: 180,
        fontSize: 16,
        display: "flex",
        justifyContent: "flex-start",
        alignItems: "center",
        borderRadius: 5,
        cursor: "pointer",
        padding: "7px 10px",
        backgroundColor: "white",
        marginBottom: 10,
        boxSizing: "border-box",
        border: `1px solid ${COLORS.primary.main}`,
        "&:hover": { backgroundColor: COLORS.primary.light },
      },
    },
  },
};

const circleToolCopy = Object.assign({}, circleTool);
// hide from top bar by removing icon
delete circleToolCopy.icon;

const imageToolId = "my-image-tool-id";

const imageTool: DrawingTools = {
  id: imageToolId,
  onDrawEnd() {},
  onDrawing() {},
  onDrawStart() {},
  onResize() {},
};

function ExternalControlsWrapper(args: ReactDrawProps) {
  const contextGetterRef = useRef<() => ReactDrawContext>(undefined);
  const [numSelected, setNumSelected] = useState(0);

  const setContextGetter = (getCtx: () => ReactDrawContext) => {
    contextGetterRef.current = getCtx;
  };

  const getCtx = () => {
    const getter = contextGetterRef.current;
    if (!getter) throw new Error("Ctx getter not set");
    return getter();
  };

  const handleSelectedToolEvent = (_event: string) => {
    const selected = getSelectedObjects(getCtx());
    setNumSelected(selected.length);
  };

  const handleClickAddCircle = () => {
    const ctx = getCtx();
    const centerPoint = getViewCenterPoint(ctx);
    createCircle(ctx, {
      pointA: centerPoint,
      pointB: [centerPoint[0] + 100, centerPoint[1] + 100],
      toolId: circleTool.id,
    });
  };

  const handleClickAddImage = () => {
    const ctx = getCtx();
    const centerPoint = getViewCenterPoint(ctx);
    const loadingEle = document.createElement("p");
    loadingEle.innerHTML = " loading...";
    createImage(ctx, {
      pointA: centerPoint,
      pointB: [centerPoint[0] + 100, centerPoint[1] + 100],
      toolId: imageTool.id,
      url: "https://picsum.photos/200",
      showLoading: true,
      loadingElement: loadingEle,
    });
  };

  const handleAddCustomText = (editable: boolean) => {
    const ctx = getCtx();
    const toolId = textAreaTool.id;
    if (!editable) {
      createText(ctx, { text: "hello, world", toolId, editable: false });
      return;
    }
    createText(ctx, {
      text: "hello, world",
      toolId,
      useTextToolDefaults: true,
    });
  };

  const handleSelectAll = () => selectAll(getCtx());
  const duplicateSelected = () => duplicateSelectedObjects(getCtx());
  const moveSelectedBack = () => bringSelectedBack(getCtx());
  const moveForward = () => moveSelectedForward(getCtx());
  const handleDelete = () => deletedSelected(getCtx());
  const handleUpdateStyles = (key: keyof ToolPropertiesMap, value: string) =>
    updateSelectedObjectsStyle(getCtx(), key, value);

  // subscribe gives back a function that removes the callback, useEffect
  // calls it when this component goes away.
  useEffect(() => selectTool.subscribe?.(handleSelectedToolEvent), []);

  return (
    <div>
      <div style={{ display: "flex", gap: 10 }}>
        <div
          style={{ paddingTop: 10, display: "flex", flexDirection: "column" }}
        >
          <div>Num Selected Items: {numSelected}</div>
          <button onClick={handleClickAddCircle}>Add Circle</button>
          <button onClick={handleClickAddImage}>Add Picture</button>
          <button onClick={handleSelectAll}>Select All</button>
          <button onClick={duplicateSelected}>Duplicate Selected</button>
          <button onClick={moveSelectedBack}>Move Selected Back</button>
          <button onClick={moveForward}>Move Selected Forward</button>
          <button onClick={handleDelete}>Delete Selected</button>
          <button onClick={() => handleAddCustomText(true)}>
            Add some editable text
          </button>
          <button onClick={() => handleAddCustomText(false)}>
            Add some not editable text
          </button>
          {numSelected > 0 && (
            <div>
              <label>Stroke color</label>
              <input
                type="color"
                onChange={(e) => handleUpdateStyles("color", e.target.value)}
              />
            </div>
          )}
        </div>
        <ReactDraw {...args} contextGetter={setContextGetter} />
      </div>
    </div>
  );
}

export const ExternalControls: StoryObj<typeof ReactDraw> = {
  render: (args) => <ExternalControlsWrapper {...args} />,
  args: {
    drawingTools: [selectTool, circleToolCopy, imageTool, textAreaTool],
    shouldKeepHistory: false,
    shouldSelectAfterCreate: true,
    hideTopBar: true,
  },
};

export const CustomizeStyles: StoryObj<typeof ReactDraw> = {
  args: {
    drawingTools,
    actionTools,
    shouldKeepHistory: true,
    shouldSelectAfterCreate: true,
    styles: {
      toolIconWrapper: {
        "&:hover": { backgroundColor: "red" },
      },
      bottomToolButton: {
        '&[data-disabled="false"]:hover': { backgroundColor: "black" },
        '&[data-disabled="false"]:hover > svg path': {
          fill: "white",
          stroke: "white",
        },
      },
    },
  },
};
