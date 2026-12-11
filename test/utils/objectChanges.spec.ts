import assert from "assert";
import { makeObjectChanges } from "../../src/utils/objectChanges";
import {
  DrawingData,
  DrawingDataMap,
  DrawingTools,
  ObjectChangeEvent,
} from "../../src/types";

// just enough of a drawing object for the parts that object changes looks at.
function makeObject(id: string): DrawingData {
  const divStyle = {
    left: "10px",
    top: "20px",
    width: "30px",
    height: "40px",
    transform: "",
    zIndex: "1",
  };
  return {
    id,
    toolId: "test-tool",
    coords: [],
    customData: new Map(),
    containerDiv: {
      style: divStyle,
      getBoundingClientRect: () => ({ width: 30, height: 40 }),
    } as unknown as HTMLDivElement,
    element: { textContent: "" } as unknown as HTMLElement,
    style: {
      lineWidth: "4",
      zIndex: "1",
      color: "#000000",
      fontSize: "14",
      background: "transparent",
      opacity: "1",
    },
  };
}

function setup(...ids: string[]) {
  return setupWithTools([], ...ids);
}

function setupWithTools(tools: DrawingTools[], ...ids: string[]) {
  const objectsMap: DrawingDataMap = new Map();
  const objects = ids.map((id) => makeObject(id));
  objects.forEach((o) => objectsMap.set(o.id, o));
  const objectChanges = makeObjectChanges(objectsMap, () => tools);
  const events: ObjectChangeEvent[] = [];
  const unsubscribe = objectChanges.subscribe((event) => events.push(event));
  return { objectsMap, objects, objectChanges, events, unsubscribe };
}

// a tool that keeps something on its objects that is not compared by default.
function makeLockTool(id: string) {
  return {
    id,
    getChangeSnapshot: (data: DrawingData) => ({
      locked: data.customData.get("locked") ?? false,
    }),
  } as unknown as DrawingTools;
}

function summary(events: ObjectChangeEvent[]) {
  return events.map((e) => [e.type, e.objects.map((o) => o.id)]);
}

describe("object changes", function () {
  it("should not alert when nothing changed", function () {
    const { objectChanges, events } = setup("a", "b");
    objectChanges.alert();
    assert.deepEqual(events, []);
  });

  it("should alert an added object", function () {
    const { objectsMap, objectChanges, events } = setup("a");
    objectsMap.set("b", makeObject("b"));
    objectChanges.alert();
    assert.deepEqual(summary(events), [["add", ["b"]]]);
  });

  it("should still give a deleted object in the event", function () {
    const { objectsMap, objects, objectChanges, events } = setup("a", "b");
    objectsMap.delete("a");
    objectChanges.alert();
    assert.deepEqual(summary(events), [["delete", ["a"]]]);
    assert.equal(events[0].objects[0], objects[0]);
  });

  it("should not alert an object that was added and deleted in between", function () {
    // ei: the selection box of the select tool
    const { objectsMap, objectChanges, events } = setup("a");
    objectsMap.set("box", makeObject("box"));
    objectsMap.delete("box");
    objectChanges.alert();
    assert.deepEqual(events, []);
  });

  it("should alert a move", function () {
    const { objects, objectChanges, events } = setup("a", "b");
    objects[0].containerDiv.style.left = "50px";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["move", ["a"]]]);
  });

  it("should give every moved object in one event", function () {
    const { objects, objectChanges, events } = setup("a", "b", "c");
    objects[0].containerDiv.style.top = "50px";
    objects[2].containerDiv.style.top = "50px";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["move", ["a", "c"]]]);
  });

  it("should alert a resize, even if the object also moved", function () {
    // ei: resizing from the top left corner
    const { objects, objectChanges, events } = setup("a");
    const style = objects[0].containerDiv.style;
    style.left = "5px";
    style.top = "15px";
    style.width = "35px";
    style.height = "45px";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["resize", ["a"]]]);
  });

  it("should alert a rotate", function () {
    const { objects, objectChanges, events } = setup("a");
    objects[0].containerDiv.style.transform = "rotate(45deg)";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["rotate", ["a"]]]);
  });

  it("should alert a layer change, and not as a style change", function () {
    const { objects, objectChanges, events } = setup("a");
    objects[0].containerDiv.style.zIndex = "5";
    objects[0].style.zIndex = "5";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["layer", ["a"]]]);
  });

  it("should alert a style change", function () {
    const { objects, objectChanges, events } = setup("a");
    objects[0].style.color = "#ff0000";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["style", ["a"]]]);
  });

  it("should alert a text change, even if the text box grew", function () {
    const { objects, objectChanges, events } = setup("a");
    (objects[0].element as HTMLElement).textContent = "hello";
    objects[0].containerDiv.style.width = "90px";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["text", ["a"]]]);
  });

  it("should send one event per type of change", function () {
    // ei: undoing a batch, or edits that were not followed by an alert.
    const { objectsMap, objects, objectChanges, events } = setup("a", "b");
    objects[0].containerDiv.style.left = "50px";
    objectsMap.delete("b");
    objectsMap.set("c", makeObject("c"));
    objectChanges.alert();
    assert.deepEqual(summary(events), [
      ["move", ["a"]],
      ["add", ["c"]],
      ["delete", ["b"]],
    ]);
  });

  it("should only alert a change once", function () {
    const { objects, objectChanges, events } = setup("a");
    objects[0].containerDiv.style.left = "50px";
    objectChanges.alert();
    objectChanges.alert();
    assert.equal(events.length, 1);
  });

  it("should not alert what changed before a reset", function () {
    const { objectsMap, objects, objectChanges, events } = setup("a");
    objects[0].containerDiv.style.left = "50px";
    objectsMap.set("b", makeObject("b"));
    objectChanges.reset();
    objectChanges.alert();
    assert.deepEqual(events, []);
  });

  it("should alert a type of change that the tool added", function () {
    const { objects, objectChanges, events } = setupWithTools(
      [makeLockTool("test-tool")],
      "a",
      "b"
    );
    objects[0].customData.set("locked", true);
    objectChanges.alert();
    objectChanges.alert();
    assert.deepEqual(summary(events), [["locked", ["a"]]]);
  });

  it("should alert the tool's type first, even if the object also moved", function () {
    const { objects, objectChanges, events } = setupWithTools(
      [makeLockTool("test-tool")],
      "a"
    );
    objects[0].customData.set("locked", true);
    objects[0].containerDiv.style.left = "50px";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["locked", ["a"]]]);
  });

  it("should still alert the built in types for a tool that added its own", function () {
    const { objects, objectChanges, events } = setupWithTools(
      [makeLockTool("test-tool")],
      "a"
    );
    objects[0].containerDiv.style.left = "50px";
    objectChanges.alert();
    assert.deepEqual(summary(events), [["move", ["a"]]]);
  });

  it("should only ask the tool that made the object", function () {
    const { objects, objectChanges, events } = setupWithTools(
      [makeLockTool("other-tool")],
      "a"
    );
    objects[0].customData.set("locked", true);
    objectChanges.alert();
    assert.deepEqual(events, []);
  });

  it("should see a tool that was given after the start", function () {
    // ei: the drawingTools prop changed
    const tools: DrawingTools[] = [];
    const { objectsMap, objectChanges, events } = setupWithTools(tools);
    tools.push(makeLockTool("test-tool"));
    const added = makeObject("a");
    objectsMap.set("a", added);
    objectChanges.alert();
    added.customData.set("locked", true);
    objectChanges.alert();
    assert.deepEqual(summary(events), [
      ["add", ["a"]],
      ["locked", ["a"]],
    ]);
  });

  it("should not alert the objects of a tool that was given after the start", function () {
    // nothing was edited, there is only something new to compare from now on.
    const tools: DrawingTools[] = [];
    const { objects, objectChanges, events } = setupWithTools(tools, "a");
    tools.push(makeLockTool("test-tool"));
    objectChanges.alert();
    assert.deepEqual(events, []);
    objects[0].customData.set("locked", true);
    objectChanges.alert();
    assert.deepEqual(summary(events), [["locked", ["a"]]]);
  });

  it("should stop alerting a listener that unsubscribed", function () {
    const { objects, objectChanges, events, unsubscribe } = setup("a");
    unsubscribe();
    objects[0].containerDiv.style.left = "50px";
    objectChanges.alert();
    assert.deepEqual(events, []);
  });
});
