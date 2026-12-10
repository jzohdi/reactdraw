import { ActionObject, Point, ReactDrawContext } from "../../types";
import { DragUndoData } from "./types";
// import { dragDivs, getRelativePoint, getTouchCoords } from "./utils";
import { getSelectedDrawingObjects } from "./getSelectedDrawingObjects";
import { alertAfterUpdate } from "../alertAfterUpdate";
import { pushActionToStack } from "../pushActionToStack";
import { SELECT_TOOL_DRAG_THRESHOLD, SELECT_TOOL_ID } from "../../constants";
import { dragDivs } from "./dragDivs";
import { getRelativePoint, getTouchCoords } from "../utils";
import { distance, getBoxSize } from "..";

function startDragging(ctx: ReactDrawContext, relativePoint: Point) {
  const state = ctx.fullState[SELECT_TOOL_ID];
  const prevPoint = state.prevPoint;
  //   console.log("start dragging");
  if (!prevPoint) {
    console.error("handleDrag prev point not set");
    return;
  }
  const selectedObjects = getSelectedDrawingObjects(
    state.selectedIds,
    ctx.objectsMap
  );
  //   console.log(state.selectedIds, ctx.objectsMap);
  dragDivs(selectedObjects, prevPoint, relativePoint);
  state.prevPoint = relativePoint;
  if (selectedObjects.length === 1) {
    alertAfterUpdate(selectedObjects[0], ctx);
  }
}

function startDrag(ctx: ReactDrawContext, relativePoint: Point) {
  const state = ctx.fullState[SELECT_TOOL_ID];
  state.prevPoint = relativePoint;
  pushDragToUndoStack(ctx);
}

function stopDrag(ctx: ReactDrawContext) {
  const state = ctx.fullState[SELECT_TOOL_ID];
  state.prevPoint = null;
  ctx.objectChanges.alert();
}

/**
 * Starts dragging the selected objects from startPoint (relative to the view
 * container). Used by the select frame handlers below, and by the select tool
 * when a press lands on an object that has no select frame yet.
 * Listens on window so the drag keeps going outside of the view container.
 */
export function startFrameDrag(
  ctx: ReactDrawContext,
  startPoint: Point,
  input: "mouse" | "touch"
) {
  let isDragging = false;
  const drag = function (relativePoint: Point) {
    if (!isDragging) {
      // a click should not move anything or push a drag to the undo stack.
      if (distance(relativePoint, startPoint) < SELECT_TOOL_DRAG_THRESHOLD) {
        return;
      }
      isDragging = true;
      startDrag(ctx, startPoint);
    }
    startDragging(ctx, relativePoint);
  };
  const handleDrag = function (e: MouseEvent) {
    e.stopPropagation();
    const point: Point = [e.clientX, e.clientY];
    drag(getRelativePoint(point, ctx.viewContainer));
  };
  const handleStopDrag = function (e: MouseEvent) {
    e.stopPropagation();
    stopDrag(ctx);
    window.removeEventListener("mousemove", handleDrag);
    window.removeEventListener("mouseup", handleStopDrag);
  };
  const handleDragTouch = function (e: TouchEvent) {
    e.stopPropagation();
    const point = getTouchCoords(e);
    drag(getRelativePoint(point, ctx.viewContainer));
  };
  const handleStopDragTouch = function (e: TouchEvent) {
    e.stopPropagation();
    stopDrag(ctx);
    window.removeEventListener("touchmove", handleDragTouch);
    window.removeEventListener("touchend", handleStopDragTouch);
    window.removeEventListener("touchcancel", handleStopDragTouch);
  };
  if (input === "mouse") {
    window.addEventListener("mousemove", handleDrag);
    window.addEventListener("mouseup", handleStopDrag);
    return;
  }
  window.addEventListener("touchmove", handleDragTouch, { passive: true });
  window.addEventListener("touchend", handleStopDragTouch, { passive: true });
  window.addEventListener("touchcancel", handleStopDragTouch, {
    passive: true,
  });
}

export default function addHandlersToSelectFrame(
  selectFrame: HTMLDivElement,
  objectId: string,
  ctx: ReactDrawContext
) {
  const handleStartDrag = function (e: MouseEvent) {
    e.stopPropagation();
    const point: Point = [e.clientX, e.clientY];
    const relativePoint = getRelativePoint(point, ctx.viewContainer);
    startFrameDrag(ctx, relativePoint, "mouse");
  };
  const handleStartDragTouch = function (e: TouchEvent) {
    e.stopPropagation();
    const startPoint = getTouchCoords(e);
    const relativePoint = getRelativePoint(startPoint, ctx.viewContainer);
    startFrameDrag(ctx, relativePoint, "touch");
  };
  //   const;
  const customState = ctx.fullState[SELECT_TOOL_ID];
  const handlers = customState.handlers[objectId] || [];
  customState.handlers[objectId] = handlers;
  handlers.push({
    ele: selectFrame,
    eventName: "mousedown",
    fn: handleStartDrag,
  });
  handlers.push({
    ele: selectFrame,
    eventName: "touchstart",
    fn: handleStartDragTouch,
  });
  selectFrame.addEventListener("mousedown", handleStartDrag);
  selectFrame.addEventListener("touchstart", handleStartDragTouch, {
    passive: true,
  });
}

function pushDragToUndoStack(ctx: ReactDrawContext) {
  const state = ctx.fullState[SELECT_TOOL_ID];
  const selectedObjects = getSelectedDrawingObjects(
    state.selectedIds,
    ctx.objectsMap
  );
  const action: ActionObject = {
    objectId: "",
    toolId: SELECT_TOOL_ID,
    toolType: "top-bar-tool",
    action: "drag",
    data: selectedObjects.map((o) => {
      const bounds = getBoxSize(o);
      return {
        objectId: o.id,
        top: bounds.top,
        left: bounds.left,
      } as DragUndoData;
    }),
  };
  pushActionToStack(action, ctx);
}
