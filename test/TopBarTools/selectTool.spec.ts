import assert from "assert";
import selectTool, { alertSelected } from "../../src/TopBarTools/SelectTool";
import { SELECT_TOOL_ID } from "../../src/constants";
import { ReactDrawContext } from "../../src/types";

// just enough of a context for alertSelected.
function makeCtx(...selectedIds: string[]): ReactDrawContext {
  return {
    fullState: { [SELECT_TOOL_ID]: { selectedIds } },
  } as unknown as ReactDrawContext;
}

function subscribe(callback: (event: string) => void): () => void {
  const unsubscribe = selectTool.subscribe?.(callback);
  assert.ok(unsubscribe);
  return unsubscribe;
}

describe("selectTool subscribe", () => {
  it("should call the callback with what is selected", () => {
    const events: string[] = [];
    const unsubscribe = subscribe((event) => events.push(event));
    alertSelected(makeCtx("a"));
    alertSelected(makeCtx());
    unsubscribe();
    assert.deepStrictEqual(events, ["selected", "none-selected"]);
  });

  it("should not call the callback after it is removed", () => {
    const events: string[] = [];
    const unsubscribe = subscribe((event) => events.push(event));
    unsubscribe();
    alertSelected(makeCtx("a"));
    assert.deepStrictEqual(events, []);
  });

  it("should only remove its own callback", () => {
    const first: string[] = [];
    const second: string[] = [];
    const unsubscribeFirst = subscribe((event) => first.push(event));
    const unsubscribeSecond = subscribe((event) => second.push(event));
    unsubscribeFirst();
    alertSelected(makeCtx("a"));
    unsubscribeSecond();
    assert.deepStrictEqual(first, []);
    assert.deepStrictEqual(second, ["selected"]);
  });

  it("should keep the callbacks when a ReactDraw unmounts", () => {
    const events: string[] = [];
    const unsubscribe = subscribe((event) => events.push(event));
    selectTool.onUnMount?.({ objectsMap: new Map() } as ReactDrawContext);
    alertSelected(makeCtx("a"));
    unsubscribe();
    assert.deepStrictEqual(events, ["selected"]);
  });

  it("should still call the next callback when one removes itself", () => {
    const events: string[] = [];
    const unsubscribeFirst = subscribe(() => unsubscribeFirst());
    const unsubscribeSecond = subscribe((event) => events.push(event));
    alertSelected(makeCtx("a"));
    unsubscribeSecond();
    assert.deepStrictEqual(events, ["selected"]);
  });

  it("should reach the callbacks from a copy of the select tool", () => {
    const events: string[] = [];
    const copy = { ...selectTool, shouldDragOnPress: true };
    const unsubscribe = copy.subscribe?.((event) => events.push(event));
    alertSelected(makeCtx("a"));
    unsubscribe?.();
    alertSelected(makeCtx("a"));
    assert.deepStrictEqual(events, ["selected"]);
  });
});
