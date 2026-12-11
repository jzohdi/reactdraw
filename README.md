# ReactDraw

![npm](https://img.shields.io/npm/v/@jzohdi/react-draw) ![downloads](https://img.shields.io/npm/dm/@jzohdi/react-draw) [![bundlephobia](https://img.shields.io/bundlephobia/minzip/@jzohdi/react-draw)](https://bundlephobia.com/package/@jzohdi/react-draw)

A plugin-architecture drawing area for React. Pick the tools you need (free draw, shapes, text, arrows, selection, erase, undo/redo, etc.), customize the UI, or build your own tools. Written in TypeScript.

- Lightweight and modular — import only the tools you use
- Customizable UI — style via `styles`/`classNames` or bring your own components
- Extensible — implement custom Drawing/Action tools and serialization
- Touch and mouse support

View the full docs and interactive demos in Storybook: [Docs & Demos][2]

Short demo: [video](https://user-images.githubusercontent.com/31998568/183299492-4cf5a7da-e7b8-4418-9b47-d04143db7baa.mp4)

## Installation

```bash
npm install @jzohdi/react-draw
# or
yarn add @jzohdi/react-draw
# or
pnpm add @jzohdi/react-draw
```

## Quickstart (minimal)

The smallest setup: a free-draw canvas with no toolbars.

```tsx
import { ReactDraw, freeDrawTool } from "@jzohdi/react-draw";

export default function MyComponent() {
  return (
    <ReactDraw
      drawingTools={[freeDrawTool]}
      actionTools={[]}
      hideTopBar={true}
      hideBottomBar={true}
    />
  );
}
```

## Full example (all tools + style controls)

```tsx
import {
  ReactDraw,
  // drawing tools
  selectTool,
  freeDrawTool,
  squareTool,
  circleTool,
  diamondTool,
  straightLineTool,
  arrowTool,
  textAreaTool,
  // action tools
  undoTool,
  redoTool,
  trashTool,
  duplicateTool,
  bringBackTool,
  bringForwardTool,
  // style components
  ColorStyle,
  BackgroundStyle,
  LineWidthStyle,
  OpacityStyle,
  FontSizeStyle,
  // menu components
  ClearAllButton,
} from "@jzohdi/react-draw";

const styleComponents = {
  color: { order: 3, component: ColorStyle },
  background: { order: 4, component: BackgroundStyle },
  lineWidth: { order: 1, component: LineWidthStyle },
  opacity: { order: 0, component: OpacityStyle },
  fontSize: { order: 2, component: FontSizeStyle },
}

export default function App() {
  return (
    <ReactDraw
      drawingTools={[
        selectTool,
        freeDrawTool,
        squareTool,
        circleTool,
        diamondTool,
        straightLineTool,
        arrowTool,
        textAreaTool,
      ]}
      actionTools={[
        undoTool,
        redoTool,
        trashTool,
        duplicateTool,
        bringBackTool,
        bringForwardTool,
      ]}
      shouldSelectAfterCreate={true}
      styleComponents={styleComponents}
      menuComponents={[ClearAllButton]}
    >
      {/* Optional children overlay inside the drawing area */}
    </ReactDraw>
  );
}
```

## Save and load (serialization)

```ts
import {
  serializeObjects,
  deserializeData,
  serializeFreeDraw,
  deserializeFreeDraw,
  Serializers,
  Deserializers,
  freeDrawTool,
} from "@jzohdi/react-draw";

const serializers: Serializers = {
  [freeDrawTool.id]: serializeFreeDraw,
};

const deserializers: Deserializers = {
  [freeDrawTool.id]: deserializeFreeDraw,
};

// Save: returns a string you can persist to localStorage or a DB
const saved = serializeObjects(serializers, ctx);

// Load: restore previously saved state
deserializeData(saved, deserializers, ctx);
```

See the Storybook guide: [Serialization (Saving + Loading)][serialization]

## API (overview)

Key props on `ReactDraw`:

- `drawingTools` (required): array of Drawing Tools to enable (e.g., `selectTool`, `freeDrawTool`).
- `actionTools` (required): array of Action Tools for the bottom bar (e.g., `undoTool`, `redoTool`).
- `layout` (optional): `"default" | "fit" | { width: number|string, height: number|string }`.
- `hideTopBar`, `hideBottomBar` (optional): hide toolbars.
- `shouldKeepHistory` (optional, default true): enable undo/redo history.
- `shouldSelectAfterCreate` (optional, default true): auto-select newly created objects.
- `isResponsive` (optional): resizes objects when the container size changes.
- `shouldCornerResizePreserveRatio` (optional): preserve aspect ratio when resizing from corners.
- `styleComponents` (optional): map of style editors to display (color, lineWidth, opacity, fontSize).
- `menuComponents` (optional): custom components rendered in the bottom menu.
- `onLoad` (optional): callback with the `ReactDrawContext` when ready (good for initial load/deserialize).
- `contextGetter` (optional): receive a getter function to access the live `ReactDrawContext` from outside.
- `onDrawingObjectChange` (optional): called when objects are added, deleted or changed. See [Object changes](#object-changes).
- `objectChangeDebounceMs` (optional, default 100): how long to wait after code outside of ReactDraw last asked for the context before checking if it changed any objects. See [Changing objects from outside](#changing-objects-from-outside).
- `styles`, `classNames` (optional): customize built-in UI via style/className maps.
- `id` (optional, default "main"): unique identifier for the drawing area.

Types are exported from the package and documented in Storybook. For full definitions, see `src/types.ts` in the repo and the [Type Descriptions][types] page.

### Tools and toolbars

- Drawing tools render in the top toolbar by default; action tools render in the bottom toolbar.
- You can explicitly place and order tools via the `postition` property on a tool:

```ts
postition?: { view: "top" | "bottom"; order?: number };
```

> Note: tools without `postition` default to top (drawing) or bottom (action) based on their type.

### Select tool options

Set options on the select tool you pass to `ReactDraw`. They are read on every press, so you can change them at any time.

- `shouldDragOnPress` (default false): pressing on an unselected object selects it and drags it in one gesture. Pressing on empty canvas still draws a selection box.

To set an option for one `ReactDraw`, pass it a copy of `selectTool`, typed as `SelectTool`. The copy can come from props or state and be recreated on every render:

```tsx
import { selectTool, squareTool, ReactDraw, type SelectTool } from "@jzohdi/react-draw";

function Canvas({ dragOnPress }: { dragOnPress: boolean }) {
  const mySelectTool: SelectTool = { ...selectTool, shouldDragOnPress: dragOnPress };
  return <ReactDraw drawingTools={[mySelectTool, squareTool]} actionTools={[]} />;
}
```

Setting an option on `selectTool` itself applies to every `ReactDraw` that uses it:

```ts
selectTool.shouldDragOnPress = true;
```

### Object changes

`onDrawingObjectChange` is called when an edit is finished, for example on mouse up after a drag and not while dragging. Use it to sync the canvas somewhere else or to announce changes to screen readers, without watching the DOM.

```tsx
<ReactDraw
  drawingTools={[selectTool, squareTool]}
  actionTools={[undoTool, redoTool]}
  onDrawingObjectChange={(event) => {
    // ei: { type: "move", objects: [DrawingData, DrawingData] }
    console.log(event.type, event.objects.map((o) => o.id));
  }}
/>
```

- `type`: `"add" | "delete" | "text" | "style" | "rotate" | "resize" | "move" | "layer"`, or a type that one of your own tools added (see below).
- `objects`: every object that changed in this way. Deleted objects are still included.

The event says what happened to the objects, not which button was pressed. Undoing a drag is a `move`, undoing a delete is an `add` and duplicating is an `add`. An edit that changes objects in more than one way sends one event per type.

ReactDraw does not ask tools what they changed. It compares the objects to how they were after the previous edit, looking at which objects exist and each object's text, `style`, rotation, size, position and z-index. The comparison is done after anything from the toolbars, the keyboard, undo/redo, style changes and menu components, and a moment (100ms, see `objectChangeDebounceMs`) after the `contextGetter` getter was last called.

An object that changed in more than one way since the last comparison is reported once, as the first of these that changed: text, style, rotate, resize, move, layer.

Outside of React, or from inside a tool, subscribe through the context:

```ts
const unsubscribe = ctx.objectChanges.subscribe((event) => { /* ... */ });
```

#### Your own tools

A tool of your own is covered without doing anything as long as what it changes is in the list above. If it keeps something else on its objects, like a value in `customData` or what is inside of the element, add `getChangeSnapshot` to the tool. Each key is a type of change, and it is sent as the event's `type` when its value is not the same as it was after the previous edit:

```ts
const lockTool: DrawingTools = {
  // ...the rest of the tool
  getChangeSnapshot: (data) => ({
    locked: data.customData.get("locked") ?? false,
  }),
};
// onDrawingObjectChange is then called with { type: "locked", objects: [...] }
```

Values are compared with `===`, so return strings, numbers or booleans and the same keys every time. These types are checked before the built in ones.

#### Changing objects from outside

If you change objects somewhere ReactDraw can't see, call `ctx.objectChanges.alert()` when you are done. Otherwise the change is reported together with the next edit. This is needed for:

- a tool's own event listeners, ei: a `window` listener.
- anything that happens later than the code that asked for the context, ei: after an `await`, in a timeout or when a message arrives from a server.
- code that calls the getter all the time, ei: every frame. The comparison waits until the getter has not been called for a moment, so it would never be done.

How long it waits is the `objectChangeDebounceMs` prop (default 100). Make it longer if your code reads the context less often than that during a drag and you get a `move` before the drag is finished. Make it shorter to hear about your own changes sooner, with 0 it is right after the code that asked for the context.

```ts
const ctx = getContext();
await somethingSlow();
createCircle(ctx, { pointA: [0, 0], pointB: [50, 50], toolId: circleTool.id });
ctx.objectChanges.alert();
```

To change objects without an event being sent, call `ctx.objectChanges.reset()` instead. For example after applying a change that came from another user, so that it is not sent back to them.

## Styling and theming

Use the `styles` and `classNames` props to customize built-in UI elements. The keys correspond to constants exported by the library (e.g., `toolIconWrapper`, `bottomToolButton`, `menuContainer`, etc.).

```tsx
const styles = {
  toolIconWrapper: { "&:hover": { backgroundColor: "#eee" } },
  bottomToolButton: {
    '&[data-disabled="false"]:hover': { backgroundColor: "#000" },
    '&[data-disabled="false"]:hover > svg path': { fill: "#fff", stroke: "#fff" },
  },
}

<ReactDraw
  drawingTools={[selectTool, freeDrawTool]}
  actionTools={[undoTool, redoTool]}
  styles={styles}
/>
```

The bottom bar can also show style editors (`styleComponents`) such as color, line width, opacity, and font size.

## Next.js / SSR

The component is client-side. In Next.js, dynamically import it client-only:

```ts
import dynamic from "next/dynamic";
const ReactDraw = dynamic(() => import("@jzohdi/react-draw").then(m => m.ReactDraw), { ssr: false });
```

See the Next.js example in `examples/`.

## FAQ

- How do I keep bundle size small?
  - Import only the tools you need. The package ships ESM/CJS builds for tree-shaking.
- Can I add my own tools?
  - Yes. Implement a `DrawingTools` or `ActionTools` object. See the Storybook pages: [Drawing Tools][drawing-tools].
- Can I control the canvas from outside ReactDraw?
  - Yes. Use `contextGetter` to get a live `ReactDrawContext`, then call utilities like `createCircle`, `createImage`, `selectAll`, or serialization APIs. See the “External Controls” story.
- Does it support touch?
  - Yes, mouse and touch are supported.
- How do I save and load?
  - Use `serializeObjects` and `deserializeData` with tool-specific (de)serializers. See [Serialization][serialization].
- Can I change default styles for new objects?
  - When nothing is selected, updates via style controls set defaults for future objects. When objects are selected, updates apply only to the selection.

## Contributing

Pull requests and issues are welcome!

## Local Development

We use [Storybook][4] for local development.

```bash
npm run storybook
```

Build the library and docs:

```bash
npm run add
```

## License

ISC — see the [License][1].

[1]: https://github.com/jzohdi/reactdraw/blob/main/LICENSE
[2]: https://jzohdi.github.io/reactdraw/?path=/docs/docs-introduction--docs
[3]: https://jzohdi.github.io/reactdraw/?path=/story/reactdraw--free-draw-only
[4]: https://storybook.js.org/
[drawing-tools]: https://jzohdi.github.io/reactdraw/?path=/story/reactdraw--playground
[serialization]: https://jzohdi.github.io/reactdraw/?path=/story/reactdraw--save-and-load-json
[types]: https://github.com/jzohdi/reactdraw/blob/main/src/types.ts
