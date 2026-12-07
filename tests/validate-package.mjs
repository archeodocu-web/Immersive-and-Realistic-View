import fs from "node:fs";
import assert from "node:assert/strict";
const root = new URL("../", import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), "utf8");
const manifest = JSON.parse(read("module.json"));
const en = JSON.parse(read("lang/en.json"));
const de = JSON.parse(read("lang/de.json"));
assert.equal(manifest.id, "immersive-and-realistic-views");
assert.equal(manifest.version, "0.4.5-alpha.4");
assert.equal(manifest.compatibility.minimum, "14");
assert.deepEqual(Object.keys(en).sort(), Object.keys(de).sort(), "Localization keys must match");
for (const file of [...manifest.esmodules, ...manifest.styles, "templates/vision-panel.hbs", "scripts/apps/vision-panel.js", "scripts/filters/distance-pixelation.js", "scripts/wall-reflections.js"]) {
  assert.ok(fs.existsSync(new URL(file, root)), `${file} is missing`);
}
const main = read("scripts/main.js");
const app = read("scripts/apps/vision-panel.js");
const template = read("templates/vision-panel.hbs");
const shader = read("scripts/filters/distance-pixelation.js");
const wallEcho = read("scripts/wall-reflections.js");
const wallEchoModule = await import(`data:text/javascript;base64,${Buffer.from(wallEcho).toString("base64")}`);
assert.match(main, /getSceneControlButtons/);
assert.match(main, /controls\?\.tokens/);
assert.match(main, /new VisionPanel/);
assert.match(app, /HandlebarsApplicationMixin/);
assert.match(app, /updateVisionMode/);
assert.match(app, /"sight\.range"/);
assert.match(app, /setFlag\(MODULE_ID, FLAG_KEY, profile\)/);
assert.match(template, /name="visionRange"/);
assert.match(template, /name="transitionWidthPercent"/);
assert.match(template, /name="transitionOpacity"/);
assert.match(template, /name="minPixelSize"/);
assert.match(template, /name="maxPixelSize"/);
assert.match(template, /name="darknessStrength"/);
assert.match(shader, /uBoundaryOpacity/);
assert.match(shader, /boundaryOpacity \*= clamp\(uDarknessStrength\[i\], 0\.0, 1\.0\)/,
  "when both effects are enabled, the soft boundary must be limited by the configured Darkness strength");
assert.match(shader, /With Darkness disabled, the boundary retains its standalone opacity/);
assert.match(app, /#applyQueue = Promise\.resolve\(\)/,
  "vision-profile writes must be serialized to avoid out-of-order async updates");
assert.match(app, /#applyChangesNow\(form, showNotification\)/);
assert.match(template, /IRV\.Panel\.BoundaryOpacityHint/);
assert.match(shader, /uEchoEnabled/);
assert.match(shader, /uMinPixelSizes/);
assert.match(shader, /irvHash/);
assert.doesNotMatch(template, /data-irv-tab|data-irv-panel|irv-tabs/);
assert.match(template, /class="irv-section blur-section"/);
assert.match(template, /name="blurEnabled"/);
assert.match(template, /name="blurStrength"/);
assert.match(app, /blurTransitionPercent/);
assert.match(shader, /uBlurEnabled/);
assert.match(shader, /insideAnyVisionRange/);
assert.match(main, /blurTransition/);
assert.match(main, /WallReflectionRenderer/);
assert.match(main, /Hooks\.on\("updateWall"/);
assert.match(main, /Hooks\.on\("createWall"/);
assert.match(main, /Hooks\.on\("deleteWall"/);
assert.match(wallEcho, /getWallCategory/);
assert.match(wallEcho, /doorSound/);
assert.match(wallEcho, /isLocked/);
assert.match(wallEcho, /isWindow/);
assert.match(wallEcho, /feelTremor/);
assert.match(wallEcho, /isBlinded/);
assert.match(wallEcho, /clipSegmentToCircle/);
assert.match(wallEcho, /canvas\?\.interface/);
assert.match(wallEcho, /getLayerByEmbeddedName/);
const clipped = wallEchoModule.clipSegmentToCircle(-5, 0, 5, 0, 0, 0, 3);
assert.ok(clipped, "a wall crossing the Tremorsense circle should be clipped");
assert.deepEqual(clipped, [{ x: -3, y: 0 }, { x: 3, y: 0 }]);
assert.equal(wallEchoModule.clipSegmentToCircle(5, 5, 8, 8, 0, 0, 3), null);
const closedDoor = {
  door: 1,
  ds: 0,
  isDoor: true,
  isOpen: false,
  sound: 20,
  doorSound: "wood",
  getWallCategory: () => "door",
  toObject() { return { door: this.door, ds: this.ds, sound: this.sound, doorSound: this.doorSound }; }
};
assert.deepEqual(
  (({ category, isDoor, isOpen, isLocked }) => ({ category, isDoor, isOpen, isLocked }))(wallEchoModule.getWallEchoProfile(closedDoor)),
  { category: "door", isDoor: true, isOpen: false, isLocked: false }
);
closedDoor.ds = 2;
assert.equal(wallEchoModule.getWallEchoProfile(closedDoor).isLocked, true, "locked doors must be recognized from the live door state");
closedDoor.ds = 1;
closedDoor.isOpen = true;
assert.equal(wallEchoModule.getWallEchoProfile(closedDoor).isOpen, true, "open doors must be recognized from the live door state");
const windowWall = { door: 0, getWallCategory: () => "window", toObject: () => ({ door: 0, sound: 30 }) };
assert.equal(wallEchoModule.getWallEchoProfile(windowWall).isWindow, true, "native window wall categories must be recognized");
assert.equal(wallEchoModule.isBlinded({ actor: { statuses: new Set(["blinded"]) } }), true);
assert.equal(wallEchoModule.isBlinded({ actor: { statuses: new Set(["poisoned"]) } }), false);
assert.equal(wallEchoModule.isBlinded({ actor: { effects: [{ name: "Blind", statuses: new Set() }] } }), true);
const tremorToken = {
  visible: true,
  center: { x: 100, y: 120 },
  document: {
    sight: { enabled: true, visionMode: "basic", range: 20 },
    toObject: () => ({ detectionModes: [{ id: "feelTremor", enabled: true, range: 30 }] })
  },
  actor: { statuses: new Set(["blinded"]) }
};
assert.deepEqual(wallEchoModule.getTremorSensor(tremorToken), { x: 100, y: 120, range: 30 });
assert.equal(wallEchoModule.getTremorSensor({ ...tremorToken, actor: { statuses: new Set() } }), null);
assert.equal(wallEchoModule.getTremorSensor({
  ...tremorToken,
  document: {
    sight: { enabled: true, visionMode: "basic", range: 20 },
    toObject: () => ({ detectionModes: [{ id: "feelTremor", enabled: false, range: 30 }] })
  }
}), null);

const graphicsInstances = [];
class FakeGraphics {
  constructor() { this.strokes = []; graphicsInstances.push(this); }
  clear() { this.strokes = []; return this; }
  moveTo(x, y) { this.start = { x, y }; return this; }
  lineTo(x, y) { this.end = { x, y }; return this; }
  stroke(style) { this.strokes.push({ start: this.start, end: this.end, style }); return this; }
  destroy() { this.destroyed = true; }
}
class LegacyFakeGraphics {
  constructor() { this.strokes = []; graphicsInstances.push(this); }
  clear() { this.strokes = []; return this; }
  lineStyle(width, color, alpha) { this.currentStyle = { width, color, alpha }; return this; }
  moveTo(x, y) { this.start = { x, y }; return this; }
  lineTo(x, y) {
    this.end = { x, y };
    this.strokes.push({ start: this.start, end: this.end, style: this.currentStyle });
    return this;
  }
  destroy() { this.destroyed = true; }
}
const parent = {
  children: [],
  addChild(child) { this.children.push(child); },
  removeChild(child) { this.children = this.children.filter(item => item !== child); }
};
globalThis.PIXI = { Graphics: FakeGraphics };
globalThis.canvas = {
  interface: parent,
  dimensions: { distancePixels: 10 },
  stage: { scale: { x: 1 } },
  walls: { placeables: [{ coords: [-500, 120, 700, 120] }] }
};
const renderer = new wallEchoModule.WallReflectionRenderer();
renderer.update([tremorToken]);
assert.equal(graphicsInstances[0].strokes.length, 3, "a sensed wall should receive three echo-outline strokes");
assert.equal(parent.children.length, 1);
const liveDoor = {
  door: 1,
  ds: 0,
  isDoor: true,
  isOpen: false,
  getWallCategory: () => "door",
  toObject() { return { door: this.door, ds: this.ds }; }
};
canvas.walls.placeables = [{ coords: [-500, 120, 700, 120], document: liveDoor }];
renderer.update([tremorToken]);
const closedDoorCore = graphicsInstances[0].strokes.find(stroke => stroke.style?.color === 0xffc66d);
assert.ok(closedDoorCore, "closed doors should use the closed-door echo colour");
liveDoor.ds = 1;
liveDoor.isOpen = true;
renderer.update([tremorToken]);
const openDoorMarks = graphicsInstances[0].strokes.filter(stroke => stroke.style?.color === 0xffd98a);
const openDoorSolid = openDoorMarks.find(stroke => Math.hypot(stroke.end.x - stroke.start.x, stroke.end.y - stroke.start.y) > 100);
assert.ok(!openDoorSolid, "an open door should not be drawn as a solid barrier");
assert.ok(openDoorMarks.length >= 2, "an open door should retain its amber jamb markers");
const liveWindow = { coords: [-500, 120, 700, 120], document: { getWallCategory: () => "window", toObject: () => ({ door: 0, sound: 30 }) } };
canvas.walls.placeables = [liveWindow];
renderer.update([tremorToken]);
assert.ok(graphicsInstances[0].strokes.some(stroke => stroke.style?.color === 0xa2efff), "windows should use a distinct glass echo colour");
assert.ok(graphicsInstances[0].strokes.some(stroke => stroke.style?.color === 0xe1fbff), "windows should show a double contour");
canvas.walls.placeables = [{ coords: [-500, 120, 700, 120] }];
renderer.update([{ ...tremorToken, actor: { statuses: new Set() } }]);
assert.equal(graphicsInstances[0].strokes.length, 0, "wall echoes should disappear when blindness is removed");
renderer.destroy();
assert.equal(parent.children.length, 0);

// Verify compatibility with older PixiJS Graphics that expose lineStyle()
// but do not expose stroke().
graphicsInstances.length = 0;
parent.children = [];
globalThis.PIXI = { Graphics: LegacyFakeGraphics };
const legacyRenderer = new wallEchoModule.WallReflectionRenderer();
legacyRenderer.update([tremorToken]);
assert.equal(graphicsInstances[0].strokes.length, 3, "legacy Graphics should render all three echo-outline strokes");
assert.equal(graphicsInstances[0].strokes[0].style.width, 7);
assert.equal(parent.children.length, 1);
legacyRenderer.destroy();
assert.equal(parent.children.length, 0);

delete globalThis.PIXI;
delete globalThis.canvas;
console.log("IRV Alpha 0.4.5-alpha.4 package structure, wall categories, live door states, wall-change hooks, PixiJS 7/8 wall-echo rendering, and localization validated.");
