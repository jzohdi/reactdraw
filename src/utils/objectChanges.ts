import { getBoxSize } from ".";
import {
  DrawingData,
  DrawingDataMap,
  DrawingTools,
  ObjectChangeEvent,
  ObjectChangeListener,
  ObjectChanges,
  ObjectChangeType,
} from "../types";
import { getRotateFromDiv } from "./select/getRotateFromDiv";

// what is remembered about an object between checks
type ObjectSnapshot = {
  object: DrawingData;
  // what the object's tool wants compared, see getChangeSnapshot in DrawingTools.
  fromTool: { [type: string]: unknown };
  text: string;
  style: string;
  rotate: number;
  width: number;
  height: number;
  left: number;
  top: number;
  zIndex: string;
};
type SnapshotKey = Exclude<keyof ObjectSnapshot, "object" | "fromTool">;

// An object that changed in more than one way is reported as the first type
// that matches. ei: resizing from the top left corner also changes top and
// left but is still a resize, typing can grow a text box but is still text.
const CHANGE_TYPES: [ObjectChangeType, SnapshotKey[]][] = [
  ["text", ["text"]],
  ["style", ["style"]],
  ["rotate", ["rotate"]],
  ["resize", ["width", "height"]],
  ["move", ["left", "top"]],
  ["layer", ["zIndex"]],
];

/**
 * Remembers what the objects looked like the last time it was asked, so that
 * it can tell subscribers what changed since then.
 *
 * Nothing that edits an object has to say what it did. Tools, undo handlers
 * and utils change the objects the same as always and alert() works out the
 * rest by comparing. If alert() is not called after an edit, the edit is not
 * lost, it is reported together with the next one.
 *
 * A tool that keeps something on its objects that is not compared here can
 * add to the comparison with getChangeSnapshot. The tools are given as a
 * function because the drawingTools prop can change.
 */
export function makeObjectChanges(
  objectsMap: DrawingDataMap,
  getDrawingTools: () => DrawingTools[]
): ObjectChanges {
  const listeners = new Set<ObjectChangeListener>();
  const takeSnapshots = () => {
    const tools = getDrawingTools();
    const snapshots = new Map<string, ObjectSnapshot>();
    for (const object of objectsMap.values()) {
      snapshots.set(object.id, takeSnapshot(object, tools));
    }
    return snapshots;
  };
  let snapshots = takeSnapshots();

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    alert() {
      const previous = snapshots;
      snapshots = takeSnapshots();
      const changes = new Map<ObjectChangeEvent["type"], DrawingData[]>();
      const addChange = (type: ObjectChangeEvent["type"], object: DrawingData) => {
        const objects = changes.get(type) ?? [];
        objects.push(object);
        changes.set(type, objects);
      };
      for (const [id, current] of snapshots) {
        const before = previous.get(id);
        const type = before ? getChangeType(before, current) : "add";
        if (type) {
          addChange(type, current.object);
        }
      }
      for (const [id, before] of previous) {
        if (!snapshots.has(id)) {
          addChange("delete", before.object);
        }
      }
      for (const [type, objects] of changes) {
        listeners.forEach((listener) => listener({ type, objects }));
      }
    },
    reset() {
      snapshots = takeSnapshots();
    },
  };
}

function takeSnapshot(object: DrawingData, tools: DrawingTools[]): ObjectSnapshot {
  const div = object.containerDiv;
  const { left, top, width, height } = getBoxSize(object);
  // not getToolById, the object's tool may not be one of the tools anymore.
  const tool = tools.find((t) => t.id === object.toolId);
  return {
    object,
    fromTool: tool?.getChangeSnapshot?.(object) ?? {},
    text: object.element?.textContent ?? "",
    // zIndex is kept out of the style so that a layer change is not a style change.
    style: JSON.stringify({ ...object.style, zIndex: undefined }),
    rotate: getRotateFromDiv(div),
    width,
    height,
    left,
    top,
    zIndex: div.style.zIndex,
  };
}

function getChangeType(
  before: ObjectSnapshot,
  current: ObjectSnapshot
): ObjectChangeEvent["type"] | null {
  // the tool's own types are first, it knows best what it did to its object.
  for (const type of Object.keys(current.fromTool)) {
    // a type that was not there before is from a change of the drawingTools
    // prop and not from an edit.
    if (type in before.fromTool && before.fromTool[type] !== current.fromTool[type]) {
      return type;
    }
  }
  for (const [type, keys] of CHANGE_TYPES) {
    if (keys.some((key) => before[key] !== current[key])) {
      return type;
    }
  }
  return null;
}
