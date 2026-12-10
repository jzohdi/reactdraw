import { getBoxSize } from ".";
import {
  DrawingData,
  DrawingDataMap,
  ObjectChangeListener,
  ObjectChanges,
  ObjectChangeType,
} from "../types";
import { getRotateFromDiv } from "./select/getRotateFromDiv";

// what is remembered about an object between checks
type ObjectSnapshot = {
  object: DrawingData;
  text: string;
  style: string;
  rotate: number;
  width: number;
  height: number;
  left: number;
  top: number;
  zIndex: string;
};
type SnapshotKey = Exclude<keyof ObjectSnapshot, "object">;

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
 */
export function makeObjectChanges(objectsMap: DrawingDataMap): ObjectChanges {
  const listeners = new Set<ObjectChangeListener>();
  let snapshots = takeSnapshots(objectsMap);

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    alert() {
      const previous = snapshots;
      snapshots = takeSnapshots(objectsMap);
      const changes = new Map<ObjectChangeType, DrawingData[]>();
      const addChange = (type: ObjectChangeType, object: DrawingData) => {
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
      snapshots = takeSnapshots(objectsMap);
    },
  };
}

function takeSnapshots(objectsMap: DrawingDataMap) {
  const snapshots = new Map<string, ObjectSnapshot>();
  for (const object of objectsMap.values()) {
    snapshots.set(object.id, takeSnapshot(object));
  }
  return snapshots;
}

function takeSnapshot(object: DrawingData): ObjectSnapshot {
  const div = object.containerDiv;
  const { left, top, width, height } = getBoxSize(object);
  return {
    object,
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
): ObjectChangeType | null {
  for (const [type, keys] of CHANGE_TYPES) {
    if (keys.some((key) => before[key] !== current[key])) {
      return type;
    }
  }
  return null;
}
