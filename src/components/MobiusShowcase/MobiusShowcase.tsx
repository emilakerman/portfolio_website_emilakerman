"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { AnimatePresence, motion } from "framer-motion";
import { theme } from "@/lib/theme";
import type { MobileProject } from "@/data/projects";
import {
  PHONE_ASPECT,
  PHONE_BUTTONS,
  PHONE_GEOMETRY,
  PHONE_THICKNESS,
  PhoneBack,
  PhoneEdge,
  PhoneFront,
  phoneVariant,
  type PhoneVariant,
} from "@/components/PhoneMockup/PhoneParts";
import {
  angleDiff,
  apply,
  clamp,
  hexToRgb,
  matFromQuat,
  mul,
  quatFromMat,
  rotX,
  rotY,
  rotZ,
  slerp,
  type Vec3,
} from "./math";
import { createDystopiaScene, type Piece } from "./dystopiaScene";

/*
 * Phones riding a Möbius strip.
 *
 * The strip is drawn on two canvases (the half behind the phones and the half
 * in front of them) and the phones are real DOM elements placed with
 * matrix3d, so they stay sharp and hoverable. Both use the same camera maths.
 *
 * A Möbius strip has one side, so a phone has to travel the loop twice to get
 * back to where it started: once showing its screen, once showing its back.
 */

const TAU = Math.PI * 2;

// The scene is laid out on a fixed-size stage and scaled to fit the page.
const STAGE_W = 1240;
const STAGE_H = 620;
const CENTER_X = STAGE_W / 2;
const CENTER_Y = 206;
const MIN_SCALE = 0.62;
const MAX_SCALE = 1.05;
// As a backdrop the ring is drawn larger, so it frames the text in front.
const BACKDROP_ZOOM = 1.12;
const BACKDROP_MIN_SCALE = 0.85;
const BACKDROP_MAX_SCALE = 1.7;

// Camera.
const PERSPECTIVE = 1800;
const VIEW = mul(rotZ((-7 * Math.PI) / 180), rotX((-26 * Math.PI) / 180));
const LIGHT: Vec3 = [-0.42, -0.72, 0.55];

// Strip.
const RADIUS = 400;
const STRIP_HALF = 150;
const SLATS = 96;
const SLAT_STEP = TAU / SLATS;
/** Radians per second: one trip around the ring takes about 34 seconds. */
const FLOW_SPEED = TAU / 34;

// Phones.
const PHONE_W = 124;
const PHONE_H = PHONE_W * PHONE_ASPECT;
/** Phones are laid out larger than shown so they stay sharp when enlarged. */
const SUPERSAMPLE = 1.5;
const PHONE_DOM_W = PHONE_W * SUPERSAMPLE;
const PHONE_DOM_T = PHONE_DOM_W * PHONE_THICKNESS;
/** The phone-shaped opening in the strip, slightly smaller than the phone. */
const SLOT_HALF_ANGLE = (PHONE_W / 2 - 5) / RADIUS;
const SLOT_HALF_HEIGHT = PHONE_H / 2 - 5;
/** How close to the viewer a picked-up phone is brought. */
const LIFT_Z = 440;

const MONO =
  'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace';
const AMBER = "#ff9a2e";
const SIGNAL_RED = "#ff4a30";

const Wrap = styled.div<{ $look: Look }>`
  position: relative;
  width: 100vw;
  margin-left: calc(50% - 50vw);
  height: clamp(
    ${STAGE_H * MIN_SCALE}px,
    ${(STAGE_H / STAGE_W) * 100}vw,
    ${STAGE_H * MAX_SCALE}px
  );

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background:
      radial-gradient(
        46% 42% at 50% 44%,
        rgba(99, 102, 241, 0.17) 0%,
        transparent 100%
      ),
      radial-gradient(
        30% 26% at 68% 62%,
        rgba(236, 72, 153, 0.07) 0%,
        transparent 100%
      );
    pointer-events: none;
  }

  ${({ $look }) =>
    $look === "dystopia" &&
    css`
      overflow: hidden;
      background: linear-gradient(
        180deg,
        transparent 0%,
        #070505 16%,
        #070505 84%,
        transparent 100%
      );

      &::before {
        background:
          radial-gradient(
            44% 44% at 50% 36%,
            rgba(255, 64, 28, 0.2) 0%,
            transparent 100%
          ),
          radial-gradient(
            38% 30% at 24% 78%,
            rgba(255, 150, 40, 0.07) 0%,
            transparent 100%
          ),
          radial-gradient(
            34% 30% at 80% 70%,
            rgba(120, 20, 10, 0.16) 0%,
            transparent 100%
          );
      }
    `}
`;

const drift = keyframes`
  0% { transform: translateY(-140px); }
  100% { transform: translateY(760px); }
`;

const blink = keyframes`
  0%, 55% { opacity: 1; }
  56%, 100% { opacity: 0.15; }
`;

/** Screen static over the whole scene: scanlines, a vignette, a rolling band. */
const Static = styled.div`
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  pointer-events: none;
  mask-image: linear-gradient(
    180deg,
    transparent 0%,
    #000 16%,
    #000 84%,
    transparent 100%
  );
  background:
    repeating-linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.2) 0 1px,
      transparent 1px 3px
    ),
    radial-gradient(
      ellipse 70% 75% at 50% 45%,
      transparent 55%,
      rgba(0, 0, 0, 0.55) 100%
    );

  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 120px;
    background: linear-gradient(
      to bottom,
      transparent,
      rgba(255, 120, 60, 0.05) 45%,
      rgba(255, 200, 170, 0.09) 50%,
      rgba(255, 120, 60, 0.05) 55%,
      transparent
    );
    animation: ${drift} 7s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      animation: none;
      opacity: 0;
    }
  }
`;

/** Readouts in the corners of the scene. */
const Hud = styled.div<{ $at: "tl" | "tr" | "bl" | "br" }>`
  position: absolute;
  z-index: 3;
  ${({ $at }) => ($at[0] === "t" ? "top: 9%;" : "bottom: 9%;")}
  ${({ $at }) => ($at[1] === "l" ? "left" : "right")}: max(20px, calc(50vw - 600px));
  text-align: ${({ $at }) => ($at[1] === "l" ? "left" : "right")};
  font-family: ${MONO};
  font-size: 11px;
  line-height: 1.7;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  white-space: nowrap;
  color: rgba(255, 154, 46, 0.62);
  pointer-events: none;

  b {
    font-weight: 700;
    color: ${AMBER};
  }

  [data-state] {
    color: ${AMBER};
  }
  [data-state="halted"],
  [data-state="locked"] {
    color: ${SIGNAL_RED};
  }

  @media (max-width: ${theme.breakpoints.md}) {
    font-size: 9px;
    letter-spacing: 1px;
    ${({ $at }) => $at !== "tl" && "display: none;"}
  }
`;

const RecDot = styled.span`
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 6px;
  border-radius: 50%;
  background: ${SIGNAL_RED};
  box-shadow: 0 0 8px ${SIGNAL_RED};
  animation: ${blink} 1.4s steps(1) infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export type Look = "aurora" | "dystopia";

/** Fills its parent, out of focus and dimmed, fading out at the edges. */
const BackdropWrap = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  opacity: 0.7;
  filter: blur(6px) saturate(1.15);
  mask-image: radial-gradient(
    ellipse 75% 70% at 50% 50%,
    #000 55%,
    transparent 100%
  );
`;

const Stage = styled.div`
  position: absolute;
  left: 50%;
  top: 0;
  width: ${STAGE_W}px;
  height: ${STAGE_H}px;
  margin-left: ${-STAGE_W / 2}px;
  transform-origin: 50% 0;
  perspective: ${PERSPECTIVE}px;
  perspective-origin: ${CENTER_X}px ${CENTER_Y}px;
  opacity: 0;
  transition: opacity 0.6s ease;
`;

const RibbonCanvas = styled.canvas<{ $front?: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: ${({ $front }) => ($front ? 100 : 1)};
  pointer-events: none;
`;

const Phone3D = styled.div`
  --phone-w: ${PHONE_DOM_W}px;
  --u: calc(var(--phone-w) / 100);
  position: absolute;
  left: ${CENTER_X}px;
  top: ${CENTER_Y}px;
  width: ${PHONE_DOM_W}px;
  height: ${PHONE_DOM_W * PHONE_ASPECT}px;
  margin-left: ${-PHONE_DOM_W / 2}px;
  margin-top: ${(-PHONE_DOM_W * PHONE_ASPECT) / 2}px;
  transform-style: preserve-3d;
  will-change: transform;
  cursor: pointer;
  outline: none;
  -webkit-tap-highlight-color: transparent;
`;

/** Keeps a picked-up phone under the pointer while it turns to face you. */
const HitPad = styled.div<{ $on: boolean }>`
  position: absolute;
  left: -25%;
  right: -25%;
  top: -8%;
  bottom: -8%;
  pointer-events: ${({ $on }) => ($on ? "auto" : "none")};
`;

/**
 * In the dystopia look a phone on the line shows as an amber monochrome
 * feed, and comes back in full colour while it is scanned or picked up.
 */
const Face = styled.div<{ $grim?: boolean }>`
  position: absolute;
  inset: 0;
  backface-visibility: hidden;

  ${({ $grim }) =>
    $grim &&
    css`
      filter: grayscale(1) sepia(1) saturate(2.3) hue-rotate(-16deg)
        brightness(0.74) contrast(1.25);
      transition: filter 0.3s ease;

      ${Phone3D}[data-live="true"] & {
        filter: none;
      }
    `}
`;

const Scanlines = styled.div<{ $v: PhoneVariant }>`
  position: absolute;
  inset: 0;
  border-radius: calc(var(--u) * ${({ $v }) => PHONE_GEOMETRY[$v].radius});
  background: repeating-linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.3) 0 2px,
    transparent 2px 6px
  );
  transition: opacity 0.3s ease;
  pointer-events: none;

  ${Phone3D}[data-live="true"] & {
    opacity: 0.2;
  }
`;

const Layer = styled.div`
  position: absolute;
  inset: 0;
`;

/** Darkens phones on the far side of the ring. */
const Shade = styled.div<{ $v: PhoneVariant }>`
  position: absolute;
  inset: 0;
  border-radius: calc(var(--u) * ${({ $v }) => PHONE_GEOMETRY[$v].radius});
  background: #06060b;
  opacity: var(--shade, 0);
  pointer-events: none;
`;

const metalAcross = (deg: number) => `linear-gradient(
  ${deg}deg,
  #131317 0%,
  #4d4d57 22%,
  #92929e 50%,
  #474751 78%,
  #121216 100%
)`;

const SideWall = styled.div<{ $v: PhoneVariant; $side: "left" | "right" }>`
  position: absolute;
  top: calc(var(--u) * ${({ $v }) => PHONE_GEOMETRY[$v].radius});
  bottom: calc(var(--u) * ${({ $v }) => PHONE_GEOMETRY[$v].radius});
  ${({ $side }) => $side}: ${-PHONE_DOM_T / 2}px;
  width: ${PHONE_DOM_T}px;
  transform: rotateY(90deg);
  background: ${metalAcross(90)};
`;

const EndWall = styled.div<{ $v: PhoneVariant; $side: "top" | "bottom" }>`
  position: absolute;
  left: calc(var(--u) * ${({ $v }) => PHONE_GEOMETRY[$v].radius});
  right: calc(var(--u) * ${({ $v }) => PHONE_GEOMETRY[$v].radius});
  ${({ $side }) => $side}: ${-PHONE_DOM_T / 2}px;
  height: ${PHONE_DOM_T}px;
  transform: rotateX(90deg);
  background: ${metalAcross(180)};
`;

/** A side button, standing just proud of the phone's edge. */
const ButtonPlate = styled.div<{
  $side: "left" | "right";
  $top: number;
  $height: number;
}>`
  position: absolute;
  top: calc(var(--u) * ${({ $top }) => $top});
  height: calc(var(--u) * ${({ $height }) => $height});
  ${({ $side }) => $side}: calc(${-PHONE_DOM_T * 0.26}px - var(--u) * 0.9);
  width: ${PHONE_DOM_T * 0.52}px;
  border-radius: calc(var(--u) * 0.8);
  transform: rotateY(90deg);
  background: linear-gradient(90deg, #3a3a43 0%, #a4a4b0 50%, #3a3a43 100%);
`;

/**
 * Outlines stacked through the phone's thickness to fill its rounded corners,
 * shaded like the side walls: bright in the middle, dark towards the faces.
 */
const EDGE_LAYERS = [-0.39, -0.26, -0.13, 0, 0.13, 0.26, 0.39].map((f) => {
  const light = Math.round(146 - Math.abs(f) * 250);
  return {
    z: f * PHONE_DOM_T,
    color: `rgb(${light}, ${light}, ${light + 12})`,
  };
});

const CaptionArea = styled.div`
  position: relative;
  max-width: 560px;
  min-height: 92px;
  margin: ${theme.spacing.md} auto 0;
  padding: 0 ${theme.spacing.lg};
  text-align: center;
`;

const CaptionName = styled.div`
  font-size: ${theme.fontSize.h3};
  font-weight: 700;
  color: ${theme.colors.text};
`;

const CaptionMeta = styled.span<{ $color: string }>`
  display: block;
  margin-bottom: ${theme.spacing.xs};
  font-size: ${theme.fontSize.xs};
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: ${({ $color }) => $color};
`;

const CaptionText = styled.p`
  margin-top: ${theme.spacing.sm};
  font-size: ${theme.fontSize.small};
  line-height: 1.6;
  color: ${theme.colors.textMuted};
`;

const TerminalMeta = styled(CaptionMeta)`
  font-family: ${MONO};
  letter-spacing: 2px;
`;

const TerminalName = styled(CaptionName)`
  font-family: ${MONO};
  letter-spacing: 3px;
  text-transform: uppercase;
`;

const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

const Hint = styled.p<{ $look?: Look }>`
  padding-top: ${theme.spacing.lg};
  font-size: ${theme.fontSize.small};
  color: ${theme.colors.textDim};

  ${({ $look }) =>
    $look === "dystopia" &&
    css`
      font-family: ${MONO};
      font-size: ${theme.fontSize.xs};
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: rgba(255, 154, 46, 0.6);
    `}

  .touch {
    display: none;
  }

  @media (hover: none) {
    .mouse {
      display: none;
    }
    .touch {
      display: inline;
    }
  }
`;

const smooth = (k: number) => k * k * (3 - 2 * k);

/** Colour of the strip as you go around it: indigo through cyan and violet. */
const hueAt = (theta: number) => 246 + 48 * Math.sin(theta - 0.7);

function pointInQuad(q: Float32Array, o: number, x: number, y: number) {
  let inside = false;
  for (let i = 0, j = 3; i < 4; j = i++) {
    const xi = q[o + i * 2];
    const yi = q[o + i * 2 + 1];
    const xj = q[o + j * 2];
    const yj = q[o + j * 2 + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** The phone itself: two faces, four walls and a filled-in edge. */
const GLYPHS = "█▓▒░#/<>_01XA47";

/** Text that resolves out of noise, like a feed locking on. */
function Decoded({ text }: { text: string }) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const steps = 12;
    let step = 0;
    const timer = window.setInterval(() => {
      step++;
      const solved = Math.floor((step / steps) * text.length);
      setShown(
        Array.from(text, (ch, i) =>
          i < solved || ch === " "
            ? ch
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        ).join(""),
      );
      if (step >= steps) window.clearInterval(timer);
    }, 32);
    return () => window.clearInterval(timer);
  }, [text]);

  return (
    <>
      <VisuallyHidden>{text}</VisuallyHidden>
      <span aria-hidden>{shown}</span>
    </>
  );
}

function PhoneModel({
  project,
  variant,
  grim = false,
}: {
  project: MobileProject;
  variant: PhoneVariant;
  grim?: boolean;
}) {
  return (
    <>
      <SideWall $v={variant} $side="left" />
      <SideWall $v={variant} $side="right" />
      <EndWall $v={variant} $side="top" />
      <EndWall $v={variant} $side="bottom" />
      {PHONE_BUTTONS[variant].map((b) => (
        <ButtonPlate
          key={`${b.side}-${b.top}`}
          $side={b.side}
          $top={b.top}
          $height={b.height}
        />
      ))}
      {EDGE_LAYERS.map(({ z, color }) => (
        <Layer key={z} style={{ transform: `translateZ(${z}px)` }}>
          <PhoneEdge variant={variant} color={color} />
        </Layer>
      ))}
      <Face
        $grim={grim}
        style={{ transform: `translateZ(${PHONE_DOM_T / 2}px)` }}
      >
        <PhoneFront
          variant={variant}
          name={project.name}
          accentColor={project.accentColor}
          screenshotUrl={project.screenshotUrl}
          buttons={false}
        />
        {grim && <Scanlines $v={variant} />}
        <Shade $v={variant} />
      </Face>
      <Face
        $grim={grim}
        style={{
          transform: `rotateY(180deg) translateZ(${PHONE_DOM_T / 2}px)`,
        }}
      >
        <PhoneBack
          variant={variant}
          name={project.name}
          accentColor={project.accentColor}
        />
        {grim && <Scanlines $v={variant} />}
        <Shade $v={variant} />
      </Face>
    </>
  );
}

interface MobiusShowcaseProps {
  projects: MobileProject[];
  /**
   * Decorative version: fills its parent, blurred and dimmed, with no
   * hovering, captions or keyboard focus. Used behind the hero text.
   */
  backdrop?: boolean;
  /**
   * "aurora" is the glass ribbon. "dystopia" is the same loop as a conveyor
   * under surveillance: dark plating, a radar sweep and a lens that watches.
   */
  look?: Look;
}

export default function MobiusShowcase({
  projects,
  backdrop = false,
  look = "aurora",
}: MobiusShowcaseProps) {
  const dystopia = look === "dystopia";
  const statusRef = useRef<HTMLSpanElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const bearingRef = useRef<HTMLSpanElement>(null);
  /** Where the mouse is over the stage, for the lens to follow. */
  const pointerRef = useRef({ x: 0, y: 0, inside: false });
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const phoneRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [active, setActiveState] = useState<number | null>(null);
  const activeRef = useRef<number | null>(null);
  const overRibbonRef = useRef(false);
  const scaleRef = useRef(1);
  /** Outlines of the strip's slats from the last frame, for hit testing. */
  const quadsRef = useRef({
    data: new Float32Array((SLATS + 32) * 8),
    count: 0,
  });
  /** Where the pointer was when it last left a phone, and which phone. */
  const leftAtRef = useRef({ index: -1, x: 0, y: 0 });

  const setActive = useCallback((index: number | null) => {
    activeRef.current = index;
    setActiveState(index);
  }, []);

  // Tapping or clicking anywhere else puts the phone back.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      const onPhone = phoneRefs.current.some((el) => el?.contains(target));
      if (!onPhone && activeRef.current !== null) setActive(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [setActive]);

  // As a backdrop nothing is hovered, so the lens follows the mouse anywhere
  // on the page.
  useEffect(() => {
    if (!backdrop || !dystopia) return;
    const onMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage || e.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      pointerRef.current = {
        x: (e.clientX - rect.left) / scaleRef.current,
        y: (e.clientY - rect.top) / scaleRef.current,
        inside: true,
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [backdrop, dystopia]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    const bctx = back?.getContext("2d");
    const fctx = front?.getContext("2d");
    if (!wrap || !stage || !back || !front || !bctx || !fctx) return;

    const count = projects.length;
    // Each phone sits one slot further round the ring and one lap ahead, so
    // neighbours alternate between screen side and back side.
    const spacing = TAU + TAU / count;
    const accents = projects.map((p) => hexToRgb(p.accentColor));
    const lift = new Array<number>(count).fill(0);
    const thetas = new Array<number>(count).fill(0);
    const zIndexes = new Array<number>(count).fill(-1);
    const order = projects.map((_, i) => i);
    const depths = new Array<number>(count).fill(0);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let flow = 0;
    let speed = reducedMotion.matches ? 0 : 1;
    let last = 0;
    let raf = 0;
    let running = false;
    let pixelScale = 1;
    /** Half the width of the stage that is actually on screen. */
    let visibleHalf = STAGE_W / 2;

    const resize = () => {
      // As a backdrop the ring is enlarged to span its parent and centred in
      // it; it is blurred anyway, so the strip is drawn at a lower resolution.
      const scale = backdrop
        ? clamp(
            (wrap.clientWidth / STAGE_W) * BACKDROP_ZOOM,
            BACKDROP_MIN_SCALE,
            BACKDROP_MAX_SCALE,
          )
        : clamp(wrap.clientWidth / STAGE_W, MIN_SCALE, MAX_SCALE);
      scaleRef.current = scale;
      visibleHalf = wrap.clientWidth / 2 / scale;
      stage.style.transform = `scale(${scale})`;
      if (backdrop) {
        stage.style.top = `${(wrap.clientHeight - STAGE_H * scale) / 2}px`;
      }
      pixelScale = backdrop
        ? scale * 0.75
        : scale * Math.min(window.devicePixelRatio || 1, 2);
      for (const canvas of [back, front]) {
        canvas.width = Math.round(STAGE_W * pixelScale);
        canvas.height = Math.round(STAGE_H * pixelScale);
      }
    };

    // Projects a point on the strip (angle around the ring, offset across the
    // strip) to the stage: [x, y, depth, perspective scale].
    const out = new Float64Array(4);
    const project = (theta: number, s: number) => {
      const half = theta * 0.5;
      const r = RADIUS + s * Math.sin(half);
      const x = r * Math.sin(theta);
      const y = s * Math.cos(half);
      const z = r * Math.cos(theta);
      const vx = VIEW[0] * x + VIEW[1] * y + VIEW[2] * z;
      const vy = VIEW[3] * x + VIEW[4] * y + VIEW[5] * z;
      const vz = VIEW[6] * x + VIEW[7] * y + VIEW[8] * z;
      const p = PERSPECTIVE / (PERSPECTIVE - vz);
      out[0] = CENTER_X + vx * p;
      out[1] = CENTER_Y + vy * p;
      out[2] = vz;
      out[3] = p;
    };

    const projectWorld = (x: number, y: number, z: number) => {
      const vx = VIEW[0] * x + VIEW[1] * y + VIEW[2] * z;
      const vy = VIEW[3] * x + VIEW[4] * y + VIEW[5] * z;
      const vz = VIEW[6] * x + VIEW[7] * y + VIEW[8] * z;
      const p = PERSPECTIVE / (PERSPECTIVE - vz);
      out[0] = CENTER_X + vx * p;
      out[1] = CENTER_Y + vy * p;
      out[2] = vz;
      out[3] = p;
    };

    /** Each phone's outline on the stage: left, top, right, bottom. */
    const boxes = new Float64Array(count * 4);
    const live = new Array<boolean>(count).fill(false);
    const scene = dystopia
      ? createDystopiaScene({
          back: bctx,
          front: fctx,
          project,
          projectWorld,
          out,
          radius: RADIUS,
          stripHalf: STRIP_HALF,
          slotHalfAngle: SLOT_HALF_ANGLE,
          slotHalfHeight: SLOT_HALF_HEIGHT,
          centerX: CENTER_X,
          centerY: CENTER_Y,
          count,
          thetas,
          lift,
          depths,
          boxes,
          tags: projects.map(
            (p, i) =>
              `U-${String(i + 1).padStart(2, "0")} ${p.framework.toUpperCase()}`,
          ),
          names: projects.map((p) => p.name.toUpperCase()),
          hud: {
            status: statusRef.current,
            clock: clockRef.current,
            bearing: bearingRef.current,
          },
        })
      : null;

    const corners = new Float64Array(16);
    const piece = { corners } as Piece;
    const corner = (i: number, theta: number, s: number) => {
      project(theta, s);
      corners[i * 2] = out[0];
      corners[i * 2 + 1] = out[1];
    };
    const line = (ctx: CanvasRenderingContext2D, a: number, b: number) => {
      ctx.beginPath();
      ctx.moveTo(corners[a * 2], corners[a * 2 + 1]);
      ctx.lineTo(corners[b * 2], corners[b * 2 + 1]);
      ctx.stroke();
    };

    /** Draws one piece of the strip between two angles. */
    const drawPiece = (
      t0: number,
      t1: number,
      slot: boolean,
      rib: boolean,
      slatId: number,
    ) => {
      const mid = (t0 + t1) / 2;
      project(mid, 0);
      const depth = out[2];
      const p = out[3];
      const ctx = depth > 0 ? fctx : bctx;
      const fade = 0.4 + 0.6 * clamp(depth / (RADIUS * 2) + 0.5, 0, 1);

      // Surface normal, for a soft two-sided shading that shows the twist.
      const half = mid / 2;
      const ch = Math.cos(half);
      const nx = ch * Math.sin(mid);
      const ny = -Math.sin(half);
      const nz = ch * Math.cos(mid);
      const vx = VIEW[0] * nx + VIEW[1] * ny + VIEW[2] * nz;
      const vy = VIEW[3] * nx + VIEW[4] * ny + VIEW[5] * nz;
      const vz = VIEW[6] * nx + VIEW[7] * ny + VIEW[8] * nz;
      const diffuse = Math.abs(vx * LIGHT[0] + vy * LIGHT[1] + vz * LIGHT[2]);
      const grazing = 1 - Math.abs(vz);
      const hue = hueAt(mid);

      // Outer corners 0-3, then the two strips either side of a phone slot.
      corner(0, t0, -STRIP_HALF);
      corner(1, t1, -STRIP_HALF);
      corner(2, t1, STRIP_HALF);
      corner(3, t0, STRIP_HALF);
      if (slot) {
        corner(4, t1, -SLOT_HALF_HEIGHT);
        corner(5, t0, -SLOT_HALF_HEIGHT);
        corner(6, t1, SLOT_HALF_HEIGHT);
        corner(7, t0, SLOT_HALF_HEIGHT);
      }

      const quads = quadsRef.current;
      if (quads.count < SLATS + 32) {
        for (let i = 0; i < 8; i++)
          quads.data[quads.count * 8 + i] = corners[i];
        quads.count++;
      }

      if (scene) {
        piece.ctx = ctx;
        piece.t0 = t0;
        piece.t1 = t1;
        piece.mid = mid;
        piece.slot = slot;
        piece.seam = rib;
        piece.slatId = slatId;
        piece.fade = fade;
        piece.diffuse = diffuse;
        piece.grazing = grazing;
        piece.scale = p;
        scene.paintPiece(piece);
        return;
      }

      // Light spilling onto the strip from the nearest phone.
      let glow = 0;
      let glowRgb: Vec3 | null = null;
      for (let i = 0; i < count; i++) {
        const d = angleDiff(mid, thetas[i]);
        const g = Math.exp(-(d * d) / 0.075);
        if (g > glow) {
          glow = g;
          glowRgb = accents[i];
        }
      }

      const fills: [number, number, number, number][] = slot
        ? [
            [0, 1, 4, 5],
            [7, 6, 2, 3],
          ]
        : [[0, 1, 2, 3]];
      for (const [a, b, c, d] of fills) {
        ctx.beginPath();
        ctx.moveTo(corners[a * 2], corners[a * 2 + 1]);
        ctx.lineTo(corners[b * 2], corners[b * 2 + 1]);
        ctx.lineTo(corners[c * 2], corners[c * 2 + 1]);
        ctx.lineTo(corners[d * 2], corners[d * 2 + 1]);
        ctx.closePath();
        ctx.fillStyle = `hsla(${hue},85%,${34 + 30 * diffuse}%,${
          (0.1 + 0.17 * grazing) * fade
        })`;
        ctx.fill();
        if (glowRgb && glow > 0.03) {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = `rgba(${glowRgb[0]},${glowRgb[1]},${glowRgb[2]},${
            0.2 * glow * fade
          })`;
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
        }
      }

      // Ribs across the strip: they move with the phones, like a conveyor.
      if (rib) {
        ctx.lineCap = "butt";
        ctx.lineWidth = Math.max(0.6, p);
        ctx.strokeStyle = `hsla(${hue},90%,82%,${0.17 * fade})`;
        if (slot) {
          line(ctx, 0, 5);
          line(ctx, 7, 3);
        } else {
          line(ctx, 0, 3);
        }
      }

      // The strip's single edge, as a glowing rail.
      ctx.lineCap = "butt";
      ctx.lineWidth = 8 * p;
      ctx.strokeStyle = `hsla(${hue},95%,66%,${0.13 * fade})`;
      line(ctx, 0, 1);
      line(ctx, 3, 2);
      ctx.lineCap = "round";
      ctx.lineWidth = 1.7 * p;
      ctx.strokeStyle = `hsl(${hue},95%,${26 + 50 * fade}%)`;
      line(ctx, 0, 1);
      line(ctx, 3, 2);
    };

    /** Outline of the opening a picked-up phone leaves in the strip. */
    const drawSlot = (index: number, amount: number) => {
      const theta = thetas[index];
      project(theta, 0);
      const ctx = out[2] > 0 ? fctx : bctx;
      const p = out[3];
      const [r, g, b] = accents[index];
      const steps = 4;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = theta - SLOT_HALF_ANGLE + (i / steps) * SLOT_HALF_ANGLE * 2;
        project(t, -SLOT_HALF_HEIGHT);
        if (i === 0) ctx.moveTo(out[0], out[1]);
        else ctx.lineTo(out[0], out[1]);
      }
      for (let i = steps; i >= 0; i--) {
        const t = theta - SLOT_HALF_ANGLE + (i / steps) * SLOT_HALF_ANGLE * 2;
        project(t, SLOT_HALF_HEIGHT);
        ctx.lineTo(out[0], out[1]);
      }
      ctx.closePath();
      ctx.lineJoin = "round";
      ctx.fillStyle = `rgba(${r},${g},${b},${0.1 * amount})`;
      ctx.fill();
      ctx.lineWidth = 7 * p;
      ctx.strokeStyle = `rgba(${r},${g},${b},${0.22 * amount})`;
      ctx.stroke();
      ctx.lineWidth = 1.6 * p;
      ctx.strokeStyle = `rgba(${r},${g},${b},${0.95 * amount})`;
      ctx.stroke();
    };

    const drawRibbon = () => {
      for (const ctx of [bctx, fctx]) {
        ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
        ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      }
      quadsRef.current.count = 0;
      scene?.drawUnder();

      const offset = flow % SLAT_STEP;
      const firstSlat = -Math.floor(flow / SLAT_STEP);
      const cuts: number[] = [];
      for (let k = 0; k < SLATS; k++) {
        const t0 = offset + k * SLAT_STEP;
        const t1 = t0 + SLAT_STEP;
        // Split the slat wherever a phone's slot starts or ends inside it.
        cuts.length = 0;
        cuts.push(t0);
        for (let i = 0; i < count; i++) {
          for (const sign of [-1, 1]) {
            const edge = thetas[i] + sign * SLOT_HALF_ANGLE;
            const e = t0 + angleDiff(edge, t0);
            if (e > t0 + 1e-4 && e < t1 - 1e-4) cuts.push(e);
          }
        }
        cuts.push(t1);
        if (cuts.length > 2) cuts.sort((a, b) => a - b);
        for (let j = 0; j < cuts.length - 1; j++) {
          const mid = (cuts[j] + cuts[j + 1]) / 2;
          let slot = false;
          for (let i = 0; i < count; i++) {
            if (Math.abs(angleDiff(mid, thetas[i])) < SLOT_HALF_ANGLE) {
              slot = true;
              break;
            }
          }
          drawPiece(cuts[j], cuts[j + 1], slot, j === 0, firstSlat + k);
        }
      }

      if (scene) {
        scene.drawOver(activeRef.current);
      } else {
        for (let i = 0; i < count; i++) {
          if (lift[i] > 0.01) drawSlot(i, smooth(lift[i]));
        }
      }
    };

    const placePhones = (dt: number) => {
      for (let i = 0; i < count; i++) {
        const theta = flow + i * spacing;
        thetas[i] = theta;
        const onStrip = mul(VIEW, mul(rotY(theta), rotX(theta / 2)));
        const c = apply(VIEW, [
          RADIUS * Math.sin(theta),
          0,
          RADIUS * Math.cos(theta),
        ]);
        depths[i] = c[2];

        const target = activeRef.current === i ? 1 : 0;
        lift[i] += (target - lift[i]) * (1 - Math.exp(-dt / 140));
        if (target === 0 && lift[i] < 0.002) lift[i] = 0;
        const e = smooth(lift[i]);

        let m = onStrip;
        let [x, y, z] = c;
        let size = 1;
        if (e > 0) {
          // Picked up: turn to face the viewer and come forward, staying
          // under the pointer.
          // On small screens the stage is cropped and scaled down, so the
          // phone is kept inside the visible part and enlarged a bit more.
          const small = clamp((1 - scaleRef.current) / (1 - MIN_SCALE), 0, 1);
          const grow = 0.2 + 0.3 * small;
          const reach = Math.max(0, visibleHalf - PHONE_W * (1 + grow));
          const p0 = PERSPECTIVE / (PERSPECTIVE - c[2]);
          let sx = c[0] * p0;
          let sy = c[1] * p0;
          sx += (clamp(sx, -reach, reach) - sx) * e;
          sy += (clamp(sy, -30, 150) - sy) * e;
          const facing = mul(rotY(clamp(-sx / 520, -1, 1) * 0.3), rotX(0.05));
          m = matFromQuat(slerp(quatFromMat(onStrip), quatFromMat(facing), e));
          z = c[2] + (LIFT_Z - c[2]) * e;
          const p1 = PERSPECTIVE / (PERSPECTIVE - z);
          x = sx / p1;
          y = sy / p1;
          size = 1 + grow * e;
        }

        const el = phoneRefs.current[i];
        if (!el) continue;
        const k = size / SUPERSAMPLE;
        el.style.transform = `matrix3d(${(m[0] * k).toFixed(5)},${(
          m[3] * k
        ).toFixed(5)},${(m[6] * k).toFixed(5)},0,${(m[1] * k).toFixed(5)},${(
          m[4] * k
        ).toFixed(5)},${(m[7] * k).toFixed(5)},0,${(m[2] * k).toFixed(5)},${(
          m[5] * k
        ).toFixed(5)},${(m[8] * k).toFixed(5)},0,${x.toFixed(2)},${y.toFixed(
          2,
        )},${z.toFixed(2)},1)`;
        // Dim phones on the far side, and faces seen nearly edge-on (like a
        // real screen off-axis; it also hides shimmer in the screenshot).
        const far = 1 - clamp(c[2] / (RADIUS * 2) + 0.5, 0, 1);
        const edgeOn = Math.pow(1 - Math.abs(m[8]), 2);
        const shade = Math.max(far * 0.55 * (1 - e), edgeOn * 0.92);
        el.style.setProperty("--shade", shade.toFixed(3));

        if (scene) {
          // Where the phone's four corners land on the stage.
          let l = Infinity;
          let t = Infinity;
          let r = -Infinity;
          let b = -Infinity;
          for (let n = 0; n < 4; n++) {
            const hx = (n & 1 ? 1 : -1) * (PHONE_W / 2) * size;
            const hy = (n & 2 ? 1 : -1) * (PHONE_H / 2) * size;
            const pz = z + m[6] * hx + m[7] * hy;
            const pp = PERSPECTIVE / (PERSPECTIVE - pz);
            const px = CENTER_X + (x + m[0] * hx + m[1] * hy) * pp;
            const py = CENTER_Y + (y + m[3] * hx + m[4] * hy) * pp;
            if (px < l) l = px;
            if (px > r) r = px;
            if (py < t) t = py;
            if (py > b) b = py;
          }
          boxes[i * 4] = l;
          boxes[i * 4 + 1] = t;
          boxes[i * 4 + 2] = r;
          boxes[i * 4 + 3] = b;

          const isLive = lift[i] > 0.02 || scene.ping[i] > 0.3;
          if (isLive !== live[i]) {
            live[i] = isLive;
            el.dataset.live = String(isLive);
          }
        }
      }

      // Stack the phones: far ones under the front half of the strip, near
      // ones over it, a picked-up phone above everything.
      order.sort((a, b) => depths[a] - depths[b]);
      for (let rank = 0; rank < count; rank++) {
        const i = order[rank];
        const z = lift[i] > 0.02 ? 500 : (depths[i] > 0 ? 200 : 20) + rank;
        if (zIndexes[i] !== z) {
          zIndexes[i] = z;
          const el = phoneRefs.current[i];
          if (el) el.style.zIndex = String(z);
        }
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(now - last, 60) : 16;
      last = now;
      const paused =
        activeRef.current !== null ||
        overRibbonRef.current ||
        reducedMotion.matches;
      speed += ((paused ? 0 : 1) - speed) * (1 - Math.exp(-dt / 240));
      flow = (flow + (dt / 1000) * FLOW_SPEED * speed) % (TAU * 2);
      placePhones(dt);
      scene?.update({
        dt: reducedMotion.matches ? 0 : dt,
        halted: paused,
        active: activeRef.current,
        pointer: pointerRef.current,
      });
      drawRibbon();
    };

    const start = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    resize();
    placePhones(16);
    scene?.update({
      dt: 0,
      halted: reducedMotion.matches,
      active: null,
      pointer: pointerRef.current,
    });
    drawRibbon();
    stage.style.opacity = "1";

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (!running) drawRibbon();
    });
    resizeObserver.observe(wrap);
    // Only animate while the strip is on screen.
    const viewObserver = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { rootMargin: "100px" },
    );
    viewObserver.observe(wrap);

    return () => {
      stop();
      resizeObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [projects, backdrop, dystopia]);

  const handleStageMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scaleRef.current;
    const y = (e.clientY - rect.top) / scaleRef.current;
    pointerRef.current = { x, y, inside: true };
    const { data, count } = quadsRef.current;
    let hit = false;
    for (let i = 0; i < count && !hit; i++)
      hit = pointInQuad(data, i * 8, x, y);
    overRibbonRef.current = hit;
  };

  const handlePhoneEnter = (index: number, e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    // A phone that has just been put back can land under a pointer that has
    // not moved; ignore that so it does not bounce up and down.
    const left = leftAtRef.current;
    if (
      left.index === index &&
      Math.hypot(e.clientX - left.x, e.clientY - left.y) < 3
    ) {
      return;
    }
    setActive(index);
  };

  const handlePhoneLeave = (index: number, e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    leftAtRef.current = { index, x: e.clientX, y: e.clientY };
    if (activeRef.current === index) setActive(null);
  };

  const handlePhoneDown = (index: number, e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    setActive(activeRef.current === index ? null : index);
  };

  const shown = active === null ? null : projects[active];

  if (backdrop) {
    return (
      <BackdropWrap ref={wrapRef} aria-hidden>
        <Stage ref={stageRef}>
          <RibbonCanvas ref={backRef} />
          {projects.map((project, i) => (
            <Phone3D
              key={project.id}
              ref={(el) => {
                phoneRefs.current[i] = el;
              }}
            >
              <PhoneModel
                project={project}
                variant={phoneVariant(project.platform, i)}
                grim={dystopia}
              />
            </Phone3D>
          ))}
          <RibbonCanvas ref={frontRef} $front />
        </Stage>
      </BackdropWrap>
    );
  }

  return (
    <>
      <Wrap ref={wrapRef} $look={look}>
        <Stage
          ref={stageRef}
          onPointerMove={handleStageMove}
          onPointerLeave={() => {
            overRibbonRef.current = false;
            pointerRef.current = { ...pointerRef.current, inside: false };
          }}
        >
          <RibbonCanvas ref={backRef} aria-hidden />
          {projects.map((project, i) => {
            const variant = phoneVariant(project.platform, i);
            return (
              <Phone3D
                key={project.id}
                ref={(el) => {
                  phoneRefs.current[i] = el;
                }}
                role="button"
                tabIndex={0}
                aria-label={`${project.name}, ${project.framework}`}
                onPointerEnter={(e) => handlePhoneEnter(i, e)}
                onPointerLeave={(e) => handlePhoneLeave(i, e)}
                onPointerDown={(e) => handlePhoneDown(i, e)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) setActive(i);
                }}
                onBlur={() => {
                  if (activeRef.current === i) setActive(null);
                }}
              >
                <HitPad $on={active === i} />
                <PhoneModel
                  project={project}
                  variant={variant}
                  grim={dystopia}
                />
              </Phone3D>
            );
          })}
          <RibbonCanvas ref={frontRef} $front aria-hidden />
        </Stage>
        {dystopia && (
          <>
            <Static aria-hidden />
            <Hud $at="tl" aria-hidden>
              <b>Loop-02</b> {"// device conveyor"}
              <br />
              <span ref={statusRef} data-state="running">
                Line running
              </span>
            </Hud>
            <Hud $at="tr" aria-hidden>
              <RecDot />
              Rec <span ref={clockRef}>T+00:00:00</span>
              <br />
              Sweep <span ref={bearingRef}>000.0°</span>
            </Hud>
            <Hud $at="bl" aria-hidden>
              Units {String(projects.length).padStart(2, "0")} online
            </Hud>
            <Hud $at="br" aria-hidden>
              All devices are monitored
            </Hud>
          </>
        )}
      </Wrap>
      <CaptionArea aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {shown ? (
            <motion.div
              key={shown.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {dystopia ? (
                <>
                  <TerminalMeta $color={SIGNAL_RED}>
                    {`Unit ${String((active ?? 0) + 1).padStart(2, "0")} // ${shown.framework}`}
                    {shown.role && ` // ${shown.role}`}
                  </TerminalMeta>
                  <TerminalName>
                    <Decoded text={shown.name} />
                  </TerminalName>
                </>
              ) : (
                <>
                  <CaptionMeta $color={shown.accentColor}>
                    {shown.framework}
                    {shown.role && ` · ${shown.role}`}
                  </CaptionMeta>
                  <CaptionName>{shown.name}</CaptionName>
                </>
              )}
              <CaptionText>{shown.description}</CaptionText>
            </motion.div>
          ) : (
            <motion.div
              key="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <Hint $look={look}>
                <span className="mouse">
                  {dystopia
                    ? "Hover the line to halt it. Hover a device to pull it off."
                    : "Hover the strip to stop it. Hover a phone to pick it up."}
                </span>
                <span className="touch">
                  {dystopia
                    ? "Tap a device to pull it off the line."
                    : "Tap a phone to pick it up."}
                </span>
              </Hint>
            </motion.div>
          )}
        </AnimatePresence>
      </CaptionArea>
    </>
  );
}
