/**
 * Draws a restrained echo outline of scene walls for blinded tokens that have
 * an active Tremorsense / Feel Tremor detection mode. This is presentation
 * only: it does not change Foundry visibility, collision, or Fog of War.
 */

const BLIND_STATUS_PATTERN = /(^|[._\s-])blind(ed|ness|heit)?$/i;


const WALL_CATEGORIES = new Set([
  "normal", "terrain", "invisible", "ethereal", "door", "secret", "window", "blank"
]);

/**
 * Read the live Foundry WallDocument rather than relying on a cached wall
 * snapshot. Foundry V14 exposes getWallCategory(), door, ds, sound and the
 * door-state accessors on the document itself.
 */
export function getWallEchoProfile(wall) {
  const document = wall?.document ?? wall;
  if (!document) return { category: "normal", isDoor: false, isSecret: false, isWindow: false, isOpen: false, isLocked: false };

  let source = {};
  try {
    source = document.toObject?.() ?? document._source ?? document;
  } catch (_error) {
    source = document._source ?? document;
  }

  let category = "normal";
  try {
    category = String(document.getWallCategory?.() ?? source.category ?? "normal").toLowerCase();
  } catch (_error) {
    category = String(source.category ?? "normal").toLowerCase();
  }
  if (!WALL_CATEGORIES.has(category)) category = "normal";

  const doorTypes = globalThis.CONST?.WALL_DOOR_TYPES ?? { NONE: 0, DOOR: 1, SECRET: 2 };
  const doorStates = globalThis.CONST?.WALL_DOOR_STATES ?? { CLOSED: 0, OPEN: 1, LOCKED: 2 };
  const doorType = Number(document.door ?? source.door ?? doorTypes.NONE);
  const doorState = Number(document.ds ?? source.ds ?? doorStates.CLOSED);
  const isSecret = doorType === doorTypes.SECRET || category === "secret";
  const isDoor = !isSecret && (doorType === doorTypes.DOOR || category === "door" || document.isDoor === true);
  const isWindow = !isSecret && !isDoor && category === "window";
  const isOpen = isDoor && (document.isOpen === true || wall?.isOpen === true || doorState === doorStates.OPEN);
  const isLocked = isDoor && !isOpen && doorState === doorStates.LOCKED;

  return {
    category: isSecret ? "secret" : isDoor ? "door" : isWindow ? "window" : category,
    isDoor,
    isSecret,
    isWindow,
    isOpen,
    isLocked,
    doorState,
    // These values are retained as part of the sensory profile so the visual
    // response can distinguish transparent, sound-blocking, and custom-sound doors.
    sound: Number(document.sound ?? source.sound ?? 0),
    doorSound: String(document.doorSound ?? source.doorSound ?? "")
  };
}

function getWallEchoStyle(profile) {
  if (profile.isDoor && profile.isOpen) {
    return { color: 0xffd98a, glow: 0xffbd59, alpha: 0.54, width: 1.05, marker: "open-door" };
  }
  if (profile.isDoor && profile.isLocked) {
    return { color: 0xff9a62, glow: 0xff6d46, alpha: 0.98, width: 1.65, marker: "locked-door" };
  }
  if (profile.isDoor) {
    return { color: 0xffc66d, glow: 0xffa43d, alpha: 0.9, width: 1.45, marker: "closed-door" };
  }

  switch (profile.category) {
    case "window":
      return { color: 0xa2efff, glow: 0x5edcf4, alpha: 0.88, width: 1.15, marker: "window" };
    case "terrain":
      return { color: 0x76cfe7, glow: 0x42a9cc, alpha: 0.66, width: 1.0, marker: "terrain" };
    case "invisible":
      return { color: 0xc3a3ff, glow: 0x9b72f0, alpha: 0.82, width: 1.15, marker: "invisible" };
    case "ethereal":
      return { color: 0xb8a9ff, glow: 0x8e7ae6, alpha: 0.58, width: 1.0, marker: "ethereal" };
    case "blank":
      return { color: 0xa8bec7, glow: 0x849ca5, alpha: 0.36, width: 0.85, marker: "blank" };
    // Secret doors intentionally retain the ordinary-wall signature until
    // discovered, avoiding an echo outline that would expose a secret door.
    case "secret":
    case "normal":
    default:
      return { color: 0x55dafa, glow: 0x39c8f2, alpha: 0.92, width: 1.15, marker: "wall" };
  }
}

function valuesOf(collection) {
  if (!collection) return [];
  if (typeof collection === "string") return [collection];
  if (Array.isArray(collection)) return collection;
  if (collection instanceof Set) return [...collection];
  if (Array.isArray(collection.contents)) return collection.contents;
  if (typeof collection[Symbol.iterator] === "function") return [...collection];
  if (typeof collection === "object") {
    return Object.entries(collection)
      .filter(([, value]) => value === true)
      .map(([key]) => key);
  }
  return [];
}

function isBlindIdentifier(value) {
  if (value == null) return false;
  const normalized = String(value).trim().replace(/\\/g, "/");
  return BLIND_STATUS_PATTERN.test(normalized)
    || (/blind(?:ed|ness|heit)?$/i.test(normalized) && !/(?:not|un)\s*blind/i.test(normalized));
}

export function isBlinded(token) {
  const actor = token?.actor ?? token?.document?.actor;
  const document = token?.document;

  for (const status of [
    ...valuesOf(actor?.statuses),
    ...valuesOf(document?.statuses)
  ]) {
    if (isBlindIdentifier(status)) return true;
  }

  for (const statusId of ["blinded", "blind"]) {
    try {
      if (document?.hasStatusEffect?.(statusId) || actor?.hasStatusEffect?.(statusId)) return true;
    } catch (_error) {
      // Some game systems expose a different status API. Active Effects below
      // remain the cross-system fallback.
    }
  }

  const effects = valuesOf(actor?.effects?.contents ?? actor?.effects);
  for (const effect of effects) {
    if (!effect || effect.disabled || effect.isSuppressed) continue;
    const statusIds = [
      ...valuesOf(effect.statuses),
      effect.statusId,
      effect.flags?.core?.statusId,
      effect._source?.flags?.core?.statusId,
      effect.name,
      effect.label
    ];
    if (statusIds.some(isBlindIdentifier)) return true;
  }

  return false;
}

function detectionModeFor(token, id) {
  const raw = token?.document?.toObject?.()?.detectionModes
    ?? token?.document?.detectionModes
    ?? [];
  if (Array.isArray(raw)) return raw.find(mode => mode?.id === id) ?? null;
  return raw?.[id] ?? null;
}

export function getTremorSensor(token) {
  if (!token?.visible || !isBlinded(token)) return null;

  const visionMode = String(token.document?.sight?.visionMode ?? "").toLowerCase();
  const feelTremor = detectionModeFor(token, "feelTremor");
  const hasNativeFeelTremor = feelTremor?.enabled === true;
  const hasTremorsenseVision = visionMode.includes("tremor")
    && token.document?.sight?.enabled !== false;

  if (!hasNativeFeelTremor && !hasTremorsenseVision) return null;

  const detectionRange = Number(feelTremor?.range);
  const nativeVisionRange = Number(token.document?.sight?.range);
  const range = hasNativeFeelTremor && Number.isFinite(detectionRange)
    ? detectionRange
    : nativeVisionRange;
  if (!Number.isFinite(range) || range <= 0) return null;

  const center = token.center;
  if (!Number.isFinite(center?.x) || !Number.isFinite(center?.y)) return null;
  return { x: center.x, y: center.y, range };
}

/** Return the portion of a segment that lies inside a circle, or null. */
export function clipSegmentToCircle(x1, y1, x2, y2, cx, cy, radius) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const fx = x1 - cx;
  const fy = y1 - cy;
  const a = dx * dx + dy * dy;
  if (a < 0.0001 || radius <= 0) return null;

  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - radius * radius;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return null;

  const root = Math.sqrt(discriminant);
  const start = Math.max(0, (-b - root) / (2 * a));
  const end = Math.min(1, (-b + root) / (2 * a));
  if (start > end) return null;

  return [
    { x: x1 + dx * start, y: y1 + dy * start },
    { x: x1 + dx * end, y: y1 + dy * end }
  ];
}

export class WallReflectionRenderer {
  constructor() {
    this.graphics = null;
    this.parent = null;
    this.#attach();
  }

  #attach() {
    const Graphics = globalThis.PIXI?.Graphics;
    const parent = canvas?.interface ?? canvas?.stage;
    if (!Graphics || !parent?.addChild) return;

    this.graphics = new Graphics();
    this.graphics.eventMode = "none";
    this.graphics.interactive = false;
    this.graphics.zIndex = Number.MAX_SAFE_INTEGER;
    this.parent = parent;
    parent.addChild(this.graphics);
  }

  update(tokens = []) {
    if (!this.graphics) this.#attach();
    if (!this.graphics) return;

    this.graphics.clear();
    const sensors = tokens.map(getTremorSensor).filter(Boolean);
    if (!sensors.length) return;

    const distancePixels = Number(canvas?.dimensions?.distancePixels ?? 0);
    if (!Number.isFinite(distancePixels) || distancePixels <= 0) return;

    const wallLayer = canvas?.walls
      ?? canvas?.getLayerByEmbeddedName?.("Wall")
      ?? canvas?.layers?.find(layer => layer?.name === "WallsLayer");
    const walls = wallLayer?.placeables ?? canvas?.scene?.walls?.contents ?? [];
    const zoom = Math.max(0.1, Number(canvas?.stage?.scale?.x ?? 1));
    const now = (globalThis.performance?.now?.() ?? Date.now()) / 1000;
    const pulse = 0.84 + 0.16 * (0.5 + 0.5 * Math.sin(now * 2.2));

    for (const wall of walls) {
      const coords = wall?.coords
        ?? wall?.document?.c
        ?? wall?.c
        ?? wall?.document?.toObject?.()?.c
        ?? wall?.toObject?.()?.c;
      if (!Array.isArray(coords) || coords.length < 4) continue;
      const [x1, y1, x2, y2] = coords.map(Number);
      if (![x1, y1, x2, y2].every(Number.isFinite)) continue;

      let bestSegment = null;
      let bestIntensity = 0;
      for (const sensor of sensors) {
        const radius = sensor.range * distancePixels;
        const clipped = clipSegmentToCircle(x1, y1, x2, y2, sensor.x, sensor.y, radius);
        if (!clipped) continue;

        const midpointX = (clipped[0].x + clipped[1].x) / 2;
        const midpointY = (clipped[0].y + clipped[1].y) / 2;
        const normalizedDistance = Math.hypot(midpointX - sensor.x, midpointY - sensor.y) / radius;
        const intensity = (0.72 + 0.28 * (1 - Math.min(1, normalizedDistance))) * pulse;
        if (intensity > bestIntensity) {
          bestIntensity = intensity;
          bestSegment = clipped;
        }
      }

      if (!bestSegment) continue;
      const [start, end] = bestSegment;
      const alpha = Math.min(1, bestIntensity);
      // Read the document every refresh: opening/locking a door or changing a
      // wall preset is reflected without rebuilding or caching the scene.
      const profile = getWallEchoProfile(wall);
      this.#drawWallEcho(start, end, profile, alpha, zoom);
    }
  }


  #drawWallEcho(start, end, profile, intensity, zoom) {
    const style = getWallEchoStyle(profile);
    const alpha = style.alpha * intensity;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length < 0.5) return;

    // An open door is a passage, not a closed barrier: show only its jambs
    // below rather than drawing a solid line across the opening.
    if (style.marker !== "open-door") {
      this.#drawLine(start, end, {
        width: 7 / zoom,
        color: style.glow,
        alpha: 0.11 * alpha
      });
      this.#drawLine(start, end, {
        width: 2.8 / zoom,
        color: style.glow,
        alpha: 0.34 * alpha
      });
      this.#drawLine(start, end, {
        width: style.width / zoom,
        color: style.color,
        alpha
      });
    }

    const dx = (end.x - start.x) / length;
    const dy = (end.y - start.y) / length;
    const nx = -dy;
    const ny = dx;

    // A window returns a double, glass-like edge instead of the solid-wall
    // signature. The offset is purely visual and does not alter wall data.
    if (profile.isWindow) {
      const offset = 2.1 / zoom;
      for (const sign of [-1, 1]) {
        const shift = { x: nx * offset * sign, y: ny * offset * sign };
        this.#drawLine(
          { x: start.x + shift.x, y: start.y + shift.y },
          { x: end.x + shift.x, y: end.y + shift.y },
          { width: 0.7 / zoom, color: 0xe1fbff, alpha: 0.55 * alpha }
        );
      }
    }

    // Door states are indicated by their own echo signature. Open doors show
    // the frame/jambs; closed and locked doors receive a short threshold mark.
    if (style.marker === "open-door" || style.marker === "closed-door" || style.marker === "locked-door") {
      const tickLength = (style.marker === "open-door" ? 5 : 3.7) / zoom;
      const inset = Math.min(7 / zoom, length * 0.18);
      const cap = point => this.#drawLine(
        { x: point.x - nx * tickLength, y: point.y - ny * tickLength },
        { x: point.x + nx * tickLength, y: point.y + ny * tickLength },
        { width: 1.05 / zoom, color: style.color, alpha: 0.82 * alpha }
      );
      if (style.marker === "open-door") {
        const startJamb = { x: start.x + dx * inset, y: start.y + dy * inset };
        const endJamb = { x: end.x - dx * inset, y: end.y - dy * inset };
        cap(startJamb);
        cap(endJamb);
      } else {
        const midpoint = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
        const markHalf = Math.min(7 / zoom, length * 0.12);
        this.#drawLine(
          { x: midpoint.x - dx * markHalf + nx * tickLength, y: midpoint.y - dy * markHalf + ny * tickLength },
          { x: midpoint.x + dx * markHalf - nx * tickLength, y: midpoint.y + dy * markHalf - ny * tickLength },
          { width: style.marker === "locked-door" ? 2 / zoom : 1.2 / zoom, color: style.color, alpha: 0.9 * alpha }
        );
      }
    }
  }

  #drawLine(start, end, style) {
    const graphics = this.graphics;
    if (!graphics) return false;

    if (typeof graphics.stroke === "function"
      && typeof graphics.moveTo === "function"
      && typeof graphics.lineTo === "function") {
      // PixiJS 8: the drawing commands are issued separately. Do not rely on
      // chaining moveTo/lineTo because older Graphics implementations return
      // a different object (or no object) from path methods.
      graphics.moveTo(start.x, start.y);
      graphics.lineTo(end.x, end.y);
      graphics.stroke({ width: style.width, color: style.color, alpha: style.alpha });
      return true;
    }

    if (typeof graphics.lineStyle === "function"
      && typeof graphics.moveTo === "function"
      && typeof graphics.lineTo === "function") {
      // PixiJS 7 / older Foundry: lineStyle(width, color, alpha) replaces
      // the newer stroke(style) call.
      graphics.lineStyle(style.width, style.color, style.alpha);
      graphics.moveTo(start.x, start.y);
      graphics.lineTo(end.x, end.y);
      return true;
    }

    return false;
  }

  destroy() {
    if (this.graphics) {
      this.parent?.removeChild?.(this.graphics);
      this.graphics.destroy?.();
    }
    this.graphics = null;
    this.parent = null;
  }
}
