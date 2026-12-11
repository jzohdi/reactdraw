import { getBoxSize } from ".";
import {
  DrawingData,
  DrawingDataMap,
  DrawingTools,
  ObjectChangeEvent,
  ObjectChangeListener,
  ObjectChanges,
} from "../types";
import { getRotateFromDiv } from "./select/getRotateFromDiv";

// what is remembered about an object between checks. each key of values is a
// type of change, it is sent when its value is not the same as the last time.
type ObjectSnapshot = {
  object: DrawingData;
  values: { [type: string]: unknown };
};

/**
 * Remembers what the objects looked like the last time it was asked, so that
 * it can tell subscribers what changed since then.
 *
 * Nothing that edits an object has to say what it did. Tools, undo handlers
 * and utils change the objects the same as always and alert() works out the
 * rest by comparing. If alert() is not called after an edit, the edit is not
 * lost, it is reported together with the next one.
 *
 * The tools are given as a function because the drawingTools prop can change.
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
        changes.set(type, [...(changes.get(type) ?? []), object]);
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
    // The order matters, an object that changed in more than one way is
    // reported as the first type that is different. The tool's own types are
    // first, it knows best what it did to its object. Then ei: resizing from
    // the top left corner also moves the object but is still a resize, typing
    // can grow a text box but is still text.
    values: {
      ...tool?.getChangeSnapshot?.(object),
      text: object.element?.textContent ?? "",
      // zIndex is kept out of the style so that a layer change is not a style change.
      style: JSON.stringify({ ...object.style, zIndex: undefined }),
      rotate: getRotateFromDiv(div),
      resize: width + "x" + height,
      move: left + "," + top,
      layer: div.style.zIndex,
    },
  };
}

function getChangeType(before: ObjectSnapshot, current: ObjectSnapshot) {
  return Object.keys(current.values).find(
    (type) =>
      // a type that was not there before is from a change of the drawingTools
      // prop and not from an edit.
      type in before.values && before.values[type] !== current.values[type]
  );
}
