import { angleDiff, clamp } from "./math";

/*
 * The "2099" look for the Möbius strip: the same loop as a conveyor in a
 * surveillance state. Dark plating with hazard edges, a radar sweep, a lens
 * at the centre that watches the pointer, embers in the air and targeting
 * brackets around the phones.
 *
 * The showcase component owns the geometry, the phones and the frame loop;
 * this file only paints.
 */

const TAU = Math.PI * 2;
const MONO =
  'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace';

const AMBER = "255,154,46";
const RED = "255,58,36";

/** Seconds for the radar sweep to go once around the ring. */
const SWEEP_PERIOD = 9;
/** How far the sweep's afterglow trails behind it, in radians. */
const SWEEP_TAIL = 1.05;
const CORE_RADIUS = 72;
const EMBERS = 64;
/** Radii of the two circles drawn on the floor of the ring. */
const FLOOR_INNER = 182;
const FLOOR_OUTER = 268;

export interface SceneEnv {
  back: CanvasRenderingContext2D;
  front: CanvasRenderingContext2D;
  /** Projects a point on the strip into `out`: [x, y, depth, scale]. */
  project(theta: number, s: number): void;
  /** Projects a point in the ring's own space into `out`. */
  projectWorld(x: number, y: number, z: number): void;
  out: Float64Array;
  radius: number;
  stripHalf: number;
  slotHalfAngle: number;
  slotHalfHeight: number;
  centerX: number;
  centerY: number;
  count: number;
  /** Per phone: where it is on the ring, how far it is picked up (0-1). */
  thetas: number[];
  lift: number[];
  depths: number[];
  /** Per phone: its outline on the stage as [left, top, right, bottom]. */
  boxes: Float64Array;
  /** Per phone: the short text shown beside its bracket. */
  tags: string[];
  names: string[];
  hud: {
    status: HTMLElement | null;
    clock: HTMLElement | null;
    bearing: HTMLElement | null;
  };
}

export interface SceneState {
  /** Milliseconds since the last frame; 0 when motion is switched off. */
  dt: number;
  halted: boolean;
  active: number | null;
  pointer: { x: number; y: number; inside: boolean };
}

export interface Piece {
  ctx: CanvasRenderingContext2D;
  /** Corner points: 0-3 the piece's outline, 4-7 the edges of a phone slot. */
  corners: Float64Array;
  t0: number;
  t1: number;
  mid: number;
  slot: boolean;
  /** True for the first piece of each slat, which carries the seam. */
  seam: boolean;
  /** Which slat of the conveyor this is; it travels with the phones. */
  slatId: number;
  /** 0.4 at the back of the ring to 1 at the front. */
  fade: number;
  diffuse: number;
  grazing: number;
  scale: number;
}

export function createDystopiaScene(env: SceneEnv) {
  const { back, front, out } = env;
  /** Rises to 1 as the sweep crosses a phone, then decays. */
  const ping = new Array<number>(env.count).fill(0);
  const pts = new Float64Array(8);

  let time = 0;
  let sweep = 0;
  let lookX = 0;
  let lookY = 0;
  let alert = 0;
  let hudAt = -1;
  let lastStatus = "";

  // Deterministic scatter, so the server and browser never disagree.
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const embers = Array.from({ length: EMBERS }, () => ({
    angle: random() * TAU,
    r: 110 + random() * 600,
    y: -300 + random() * 620,
    rise: 7 + random() * 20,
    size: 0.6 + random() * 1.5,
    phase: random() * TAU,
  }));

  const at = (i: number, theta: number, s: number) => {
    env.project(theta, s);
    pts[i * 2] = out[0];
    pts[i * 2 + 1] = out[1];
  };
  const quad = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    ctx.lineTo(pts[2], pts[3]);
    ctx.lineTo(pts[4], pts[5]);
    ctx.lineTo(pts[6], pts[7]);
    ctx.closePath();
  };

  /** How brightly the sweep lights a point at this angle on the ring. */
  const sweepGlow = (theta: number) => {
    const behind = angleDiff(theta, sweep);
    if (behind >= 0)
      return behind < SWEEP_TAIL ? (1 - behind / SWEEP_TAIL) ** 2 : 0;
    return behind > -0.05 ? 1 + behind / 0.05 : 0;
  };

  const update = (state: SceneState) => {
    const seconds = state.dt / 1000;
    time += seconds;
    sweep = (sweep - (seconds * TAU) / SWEEP_PERIOD + TAU) % TAU;

    for (let i = 0; i < env.count; i++) {
      const hit = Math.abs(angleDiff(env.thetas[i], sweep)) < 0.09;
      ping[i] = hit ? 1 : ping[i] * Math.exp(-seconds / 0.55);
    }
    for (const e of embers) {
      e.y -= e.rise * seconds;
      e.angle += 0.03 * seconds;
      if (e.y < -300) e.y += 620;
    }

    // The lens looks at a picked-up phone, else the pointer, else the sweep.
    let tx: number;
    let ty: number;
    if (state.active !== null) {
      const o = state.active * 4;
      tx = (env.boxes[o] + env.boxes[o + 2]) / 2;
      ty = (env.boxes[o + 1] + env.boxes[o + 3]) / 2;
    } else if (state.pointer.inside) {
      tx = state.pointer.x;
      ty = state.pointer.y;
    } else {
      env.projectWorld(
        env.radius * Math.sin(sweep),
        0,
        env.radius * Math.cos(sweep),
      );
      tx = out[0];
      ty = out[1];
    }
    const dx = tx - env.centerX;
    const dy = ty - env.centerY;
    const reach = Math.min(1, Math.hypot(dx, dy) / 420);
    const dir = Math.atan2(dy, dx);
    const ease = seconds > 0 ? 1 - Math.exp(-seconds / 0.14) : 1;
    lookX += (Math.cos(dir) * reach * 21 - lookX) * ease;
    lookY += (Math.sin(dir) * reach * 17 - lookY) * ease;
    alert += ((state.active !== null ? 1 : 0) - alert) * ease;

    // Readouts in the corners, refreshed a few times a second.
    if (time - hudAt > 0.12 || hudAt < 0) {
      hudAt = time;
      const { status, clock, bearing } = env.hud;
      const text =
        state.active !== null
          ? "TARGET LOCKED"
          : state.halted
            ? "LINE HALTED"
            : "LINE RUNNING";
      if (status && text !== lastStatus) {
        lastStatus = text;
        status.textContent = text;
        status.dataset.state =
          state.active !== null
            ? "locked"
            : state.halted
              ? "halted"
              : "running";
      }
      if (clock) {
        const total = Math.floor(time);
        const two = (n: number) => String(n).padStart(2, "0");
        clock.textContent = `T+${two(Math.floor(total / 3600))}:${two(
          Math.floor(total / 60) % 60,
        )}:${two(total % 60)}`;
      }
      if (bearing) {
        bearing.textContent = `${((sweep / TAU) * 360).toFixed(1).padStart(5, "0")}°`;
      }
    }
  };

  /** A circle on the floor of the ring, split between the two canvases. */
  const floorRing = (r: number, alpha: number, dash: number[]) => {
    for (const ctx of [back, front]) {
      // Angles where cos > 0 face the viewer.
      const from = ctx === front ? -Math.PI / 2 : Math.PI / 2;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = from + (i / 40) * Math.PI;
        env.projectWorld(r * Math.sin(a), 0, r * Math.cos(a));
        if (i === 0) ctx.moveTo(out[0], out[1]);
        else ctx.lineTo(out[0], out[1]);
      }
      ctx.setLineDash(dash);
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${AMBER},${alpha * (ctx === front ? 1 : 0.55)})`;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  const drawFloor = () => {
    floorRing(FLOOR_INNER, 0.22, [3, 7]);
    floorRing(FLOOR_OUTER, 0.16, []);
    // Bearing marks between the two rings.
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const ctx = Math.cos(a) > 0 ? front : back;
      const inner = FLOOR_OUTER - (i % 6 === 0 ? 26 : 10);
      env.projectWorld(inner * Math.sin(a), 0, inner * Math.cos(a));
      ctx.beginPath();
      ctx.moveTo(out[0], out[1]);
      env.projectWorld(FLOOR_OUTER * Math.sin(a), 0, FLOOR_OUTER * Math.cos(a));
      ctx.lineTo(out[0], out[1]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${AMBER},${ctx === front ? 0.3 : 0.16})`;
      ctx.stroke();
    }
  };

  const drawSweep = () => {
    const steps = 18;
    const inner = FLOOR_INNER;
    for (let i = 0; i < steps; i++) {
      const a0 = sweep + (i / steps) * SWEEP_TAIL;
      const a1 = sweep + ((i + 1) / steps) * SWEEP_TAIL;
      const ctx = Math.cos((a0 + a1) / 2) > 0 ? front : back;
      env.projectWorld(inner * Math.sin(a0), 0, inner * Math.cos(a0));
      pts[0] = out[0];
      pts[1] = out[1];
      env.projectWorld(env.radius * Math.sin(a0), 0, env.radius * Math.cos(a0));
      pts[2] = out[0];
      pts[3] = out[1];
      env.projectWorld(env.radius * Math.sin(a1), 0, env.radius * Math.cos(a1));
      pts[4] = out[0];
      pts[5] = out[1];
      env.projectWorld(inner * Math.sin(a1), 0, inner * Math.cos(a1));
      pts[6] = out[0];
      pts[7] = out[1];
      quad(ctx);
      ctx.fillStyle = `rgba(${RED},${0.2 * (1 - i / steps) ** 2})`;
      ctx.fill();
    }
    // The leading edge of the beam.
    const ctx = Math.cos(sweep) > 0 ? front : back;
    env.projectWorld(inner * Math.sin(sweep), 0, inner * Math.cos(sweep));
    const x0 = out[0];
    const y0 = out[1];
    env.projectWorld(
      env.radius * Math.sin(sweep),
      0,
      env.radius * Math.cos(sweep),
    );
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(out[0], out[1]);
    ctx.lineWidth = 5;
    ctx.strokeStyle = `rgba(${RED},0.16)`;
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(255,170,140,0.9)";
    ctx.stroke();
  };

  const drawEmbers = (ctx: CanvasRenderingContext2D) => {
    for (const e of embers) {
      env.projectWorld(e.r * Math.sin(e.angle), e.y, e.r * Math.cos(e.angle));
      if (out[2] > 0 !== (ctx === front)) continue;
      const near = clamp(out[2] / 1300 + 0.5, 0, 1);
      const twinkle = 0.55 + 0.45 * Math.sin(time * 2.3 + e.phase);
      // Fade out towards the top and bottom of their climb.
      const span = 1 - Math.abs((e.y - 10) / 310) ** 3;
      const alpha = (0.18 + 0.55 * near) * twinkle * clamp(span, 0, 1);
      const size = e.size * out[3] * (0.7 + 0.6 * near);
      ctx.fillStyle = `rgba(255,${150 + Math.round(60 * near)},80,${alpha})`;
      ctx.fillRect(out[0] - size / 2, out[1] - size / 2, size, size);
    }
  };

  /** The axle through the ring and the lens that sits on it. */
  const drawCore = () => {
    const ctx = front;
    const cx = env.centerX;
    const cy = env.centerY;

    // Axle.
    env.projectWorld(0, -250, 0);
    const topY = out[1];
    env.projectWorld(0, 360, 0);
    const bottomY = out[1];
    const beam = ctx.createLinearGradient(0, topY, 0, bottomY);
    beam.addColorStop(0, `rgba(${RED},0)`);
    beam.addColorStop(0.35, `rgba(${RED},0.55)`);
    beam.addColorStop(0.6, `rgba(${RED},0.4)`);
    beam.addColorStop(1, `rgba(${RED},0)`);
    ctx.fillStyle = beam;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(cx - 7, topY, 14, bottomY - topY);
    ctx.globalAlpha = 1;
    ctx.fillRect(cx - 0.75, topY, 1.5, bottomY - topY);

    // Haze around the lens.
    const pulse = 0.85 + 0.15 * Math.sin(time * 1.7);
    ctx.globalCompositeOperation = "lighter";
    const haze = ctx.createRadialGradient(
      cx,
      cy,
      CORE_RADIUS * 0.6,
      cx,
      cy,
      205,
    );
    haze.addColorStop(0, `rgba(${RED},${(0.3 + 0.2 * alert) * pulse})`);
    haze.addColorStop(0.45, `rgba(255,90,30,${0.08 * pulse})`);
    haze.addColorStop(1, "rgba(255,90,30,0)");
    ctx.fillStyle = haze;
    ctx.fillRect(cx - 205, cy - 205, 410, 410);
    ctx.globalCompositeOperation = "source-over";

    // Housing.
    const body = ctx.createRadialGradient(
      cx - 22,
      cy - 28,
      6,
      cx,
      cy,
      CORE_RADIUS,
    );
    body.addColorStop(0, "#2a2226");
    body.addColorStop(0.55, "#0d0b0d");
    body.addColorStop(1, "#040404");
    ctx.beginPath();
    ctx.arc(cx, cy, CORE_RADIUS, 0, TAU);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = `rgba(${AMBER},0.12)`;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = `rgba(${AMBER},0.85)`;
    ctx.stroke();

    // Graduated ring, turning slowly.
    ctx.lineWidth = 1;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU + time * 0.12;
      const long = i % 4 === 0;
      const r0 = CORE_RADIUS - (long ? 13 : 9);
      const r1 = CORE_RADIUS - 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.strokeStyle = `rgba(${AMBER},${long ? 0.7 : 0.32})`;
      ctx.stroke();
    }
    // Three arcs turning the other way.
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(${RED},0.75)`;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU - time * 0.45;
      ctx.beginPath();
      ctx.arc(cx + lookX * 0.35, cy + lookY * 0.35, 50, a, a + 1.25);
      ctx.stroke();
    }

    // Iris and pupil, turned towards whatever it is watching.
    const ix = cx + lookX;
    const iy = cy + lookY;
    const irisR = 30 + 4 * alert;
    const iris = ctx.createRadialGradient(ix, iy, 2, ix, iy, irisR);
    iris.addColorStop(0, "#fff1d8");
    iris.addColorStop(0.22, "#ff8a3c");
    iris.addColorStop(0.55, "#e02412");
    iris.addColorStop(1, "#2a0503");
    ctx.beginPath();
    ctx.arc(ix, iy, irisR, 0, TAU);
    ctx.fillStyle = iris;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(255,190,150,0.7)";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ix + lookX * 0.18, iy + lookY * 0.18, 8.5 - 3 * alert, 0, TAU);
    ctx.fillStyle = "#050202";
    ctx.fill();

    // Glass highlight and an anamorphic flare across the lens.
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy - 30, 17, 8, -0.6, 0, TAU);
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    const flareW = 170 + 60 * alert;
    const flare = ctx.createLinearGradient(ix - flareW, 0, ix + flareW, 0);
    flare.addColorStop(0, "rgba(255,80,40,0)");
    flare.addColorStop(0.5, `rgba(255,150,110,${0.55 * pulse})`);
    flare.addColorStop(1, "rgba(255,80,40,0)");
    ctx.fillStyle = flare;
    ctx.fillRect(ix - flareW, iy - 1, flareW * 2, 2);
    ctx.globalCompositeOperation = "source-over";
  };

  /** Everything that sits behind the strip. Called before its pieces. */
  const drawUnder = () => {
    drawEmbers(back);
    drawCore();
    drawFloor();
    drawSweep();
  };

  const paintPiece = (piece: Piece) => {
    const {
      ctx,
      corners: c,
      t0,
      t1,
      mid,
      slot,
      fade,
      diffuse,
      grazing,
    } = piece;
    const p = piece.scale;
    const lit = sweepGlow(mid);

    // Plating: near-opaque steel, lit from above.
    const steel = Math.round((9 + 30 * diffuse) * (0.55 + 0.45 * fade));
    const fills: [number, number, number, number][] = slot
      ? [
          [0, 1, 4, 5],
          [7, 6, 2, 3],
        ]
      : [[0, 1, 2, 3]];
    for (const [i0, i1, i2, i3] of fills) {
      ctx.beginPath();
      ctx.moveTo(c[i0 * 2], c[i0 * 2 + 1]);
      ctx.lineTo(c[i1 * 2], c[i1 * 2 + 1]);
      ctx.lineTo(c[i2 * 2], c[i2 * 2 + 1]);
      ctx.lineTo(c[i3 * 2], c[i3 * 2 + 1]);
      ctx.closePath();
      ctx.fillStyle = `rgba(${steel},${steel + 1},${steel + 5},0.9)`;
      ctx.fill();
      const warm = 0.07 * grazing * fade + 0.3 * lit * fade;
      if (warm > 0.01) {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = `rgba(${lit > 0.02 ? RED : AMBER},${warm})`;
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }
    }

    // Seams between the plates; every fourth one is a heavier joint.
    if (piece.seam) {
      const heavy = piece.slatId % 4 === 0;
      ctx.lineCap = "butt";
      ctx.lineWidth = Math.max(0.6, (heavy ? 1.6 : 1) * p);
      ctx.strokeStyle = `rgba(${AMBER},${(heavy ? 0.34 : 0.1) * fade})`;
      const seam = (a: number, b: number) => {
        ctx.beginPath();
        ctx.moveTo(c[a * 2], c[a * 2 + 1]);
        ctx.lineTo(c[b * 2], c[b * 2 + 1]);
        ctx.stroke();
      };
      if (slot) {
        seam(0, 5);
        seam(7, 3);
      } else {
        seam(0, 3);
      }
    }

    // Hazard stripes along both edges, slanted, on every other plate.
    const band = 15;
    const slant = (t1 - t0) * 0.9;
    if (piece.slatId % 2 === 0) {
      for (const side of [-1, 1]) {
        const edge = side * env.stripHalf;
        const inside = side * (env.stripHalf - band);
        at(0, t0, edge);
        at(1, t1, edge);
        at(2, t1 + slant, inside);
        at(3, t0 + slant, inside);
        quad(ctx);
        ctx.fillStyle = `rgba(255,${Math.round(150 + 40 * diffuse)},20,${0.82 * fade})`;
        ctx.fill();
      }
    }

    // Rails: a thin line inside each hazard band and a glowing outer edge.
    const rail = (s: number, width: number, style: string) => {
      at(0, t0, s);
      at(1, t1, s);
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      ctx.lineTo(pts[2], pts[3]);
      ctx.lineWidth = width;
      ctx.strokeStyle = style;
      ctx.stroke();
    };
    ctx.lineCap = "butt";
    for (const side of [-1, 1]) {
      rail(
        side * (env.stripHalf - band - 5),
        Math.max(0.6, p),
        `rgba(${AMBER},${0.3 * fade})`,
      );
      rail(side * env.stripHalf, 7 * p, `rgba(${AMBER},${0.1 * fade})`);
      ctx.lineCap = "round";
      rail(
        side * env.stripHalf,
        1.6 * p,
        `rgba(${AMBER},${0.35 + 0.6 * fade})`,
      );
      ctx.lineCap = "butt";
      // Warning lights chasing each other along the rail, against the flow.
      const run = Math.max(0, Math.cos(mid * 4 + time * 2.4 + side)) ** 14;
      if (run > 0.04) {
        ctx.globalCompositeOperation = "lighter";
        rail(side * env.stripHalf, 4 * p, `rgba(${RED},${run * fade})`);
        ctx.globalCompositeOperation = "source-over";
      }
    }
  };

  /** The frame around a phone's bay in the conveyor. */
  const drawBay = (index: number) => {
    const theta = env.thetas[index];
    env.project(theta, 0);
    const ctx = out[2] > 0 ? front : back;
    const p = out[3];
    const dim = out[2] > 0 ? 1 : 0.5;
    const open = env.lift[index];
    const hot = Math.max(ping[index], open);
    const steps = 4;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = theta - env.slotHalfAngle + (i / steps) * env.slotHalfAngle * 2;
      env.project(t, -env.slotHalfHeight);
      if (i === 0) ctx.moveTo(out[0], out[1]);
      else ctx.lineTo(out[0], out[1]);
    }
    for (let i = steps; i >= 0; i--) {
      const t = theta - env.slotHalfAngle + (i / steps) * env.slotHalfAngle * 2;
      env.project(t, env.slotHalfHeight);
      ctx.lineTo(out[0], out[1]);
    }
    ctx.closePath();
    ctx.lineJoin = "round";
    if (open > 0.01) {
      ctx.fillStyle = `rgba(${RED},${0.12 * open})`;
      ctx.fill();
    }
    ctx.lineWidth = 6 * p;
    ctx.strokeStyle = `rgba(${RED},${0.3 * hot * dim})`;
    ctx.stroke();
    ctx.lineWidth = 1.4 * p;
    ctx.strokeStyle =
      hot > 0.5
        ? `rgba(255,120,90,${(0.5 + 0.5 * hot) * dim})`
        : `rgba(${AMBER},${(0.4 + 0.5 * hot) * dim})`;
    ctx.stroke();
  };

  /** Targeting brackets and a tag beside each phone that faces the viewer. */
  const drawBrackets = (active: number | null) => {
    const ctx = front;
    ctx.font = `600 10px ${MONO}`;
    ctx.textBaseline = "alphabetic";
    for (let i = 0; i < env.count; i++) {
      const picked = env.lift[i];
      if (env.depths[i] <= 40 && picked < 0.05) continue;
      const o = i * 4;
      const pad = 9 + 5 * picked;
      const l = env.boxes[o] - pad;
      const t = env.boxes[o + 1] - pad;
      const r = env.boxes[o + 2] + pad;
      const b = env.boxes[o + 3] + pad;
      const locked = active === i;
      const hot = Math.max(ping[i], picked);
      const near = clamp((env.depths[i] - 40) / 160, 0, 1);
      const alpha = Math.max(picked, near) * (0.5 + 0.5 * hot);
      const arm = Math.min(16, (r - l) * 0.3);
      const colour = locked || hot > 0.5 ? "255,96,72" : AMBER;

      ctx.lineWidth = 1.5;
      ctx.lineCap = "square";
      ctx.strokeStyle = `rgba(${colour},${alpha})`;
      ctx.beginPath();
      ctx.moveTo(l, t + arm);
      ctx.lineTo(l, t);
      ctx.lineTo(l + arm, t);
      ctx.moveTo(r - arm, t);
      ctx.lineTo(r, t);
      ctx.lineTo(r, t + arm);
      ctx.moveTo(r, b - arm);
      ctx.lineTo(r, b);
      ctx.lineTo(r - arm, b);
      ctx.moveTo(l + arm, b);
      ctx.lineTo(l, b);
      ctx.lineTo(l, b - arm);
      ctx.stroke();

      const text = locked ? `LOCK ▸ ${env.names[i]}` : env.tags[i];
      ctx.textAlign = "left";
      ctx.fillStyle = `rgba(${colour},${alpha})`;
      ctx.fillText(text, l, t - 6);
      // A tick that blinks while the sweep is on the phone.
      if (hot > 0.3) {
        ctx.fillRect(r - 5, t - 12, 5, 5);
      }
    }
  };

  /** Everything that sits on top of the strip. Called after its pieces. */
  const drawOver = (active: number | null) => {
    for (let i = 0; i < env.count; i++) drawBay(i);
    drawEmbers(front);
    drawBrackets(active);
  };

  return { ping, update, drawUnder, paintPiece, drawOver };
}

export type DystopiaScene = ReturnType<typeof createDystopiaScene>;
