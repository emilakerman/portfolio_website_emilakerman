"use client";

import { useRef, useState, type CSSProperties } from "react";
import styled, { keyframes } from "styled-components";
import { theme } from "@/lib/theme";

const float = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-8px); }
`;

const shimmer = keyframes`
  0% { background-position: -200px 0; }
  100% { background-position: 200px 0; }
`;

const flow = keyframes`
  0% { background-position: 0 -60%, 0 0; }
  100% { background-position: 0 160%, 0 0; }
`;

/**
 * The exploded view: the frame tips back into an isometric pose and the
 * layers of the stack separate underneath it. Angles in degrees, the shift
 * as a percentage of the frame's width (it makes room for the labels).
 */
const POSE = { tilt: 56, turn: -32, scale: 0.64, shift: -15 };
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const PATTERNS = ["routes", "nodes", "grid"] as const;

const pattern = (kind: (typeof PATTERNS)[number], color: string) => {
  const ink = `color-mix(in srgb, ${color} 34%, transparent)`;
  if (kind === "routes") {
    return `repeating-linear-gradient(to bottom, ${ink} 0 2px, transparent 2px 15px)`;
  }
  if (kind === "nodes") {
    return `radial-gradient(circle, ${ink} 0 1.8px, transparent 2.4px) 0 0 / 18px 18px`;
  }
  return `linear-gradient(${ink} 1px, transparent 1px) 0 0 / 22px 22px,
    linear-gradient(90deg, ${ink} 1px, transparent 1px) 0 0 / 22px 22px`;
};

/** Stays put while its contents move, so hovering never flickers. */
const HoverArea = styled.div`
  position: relative;
`;

const Wrapper = styled.div<{ $delay: number }>`
  position: relative;
  width: 100%;
  /* Lets the layers space themselves relative to the frame's width. */
  container-type: inline-size;
  animation: ${float} 7s ease-in-out infinite;
  animation-delay: ${({ $delay }) => $delay}s;
  perspective: 1200px;
`;

const Glow = styled.div<{ $color: string }>`
  position: absolute;
  inset: -24px;
  border-radius: 40px;
  background: radial-gradient(
    ellipse at center,
    ${({ $color }) => $color}22 0%,
    transparent 70%
  );
  z-index: 0;
`;

/** Holds the frame and its layers in one 3D space. */
const Stack = styled.div`
  position: relative;
  z-index: 1;
  transform-style: preserve-3d;
  transform: translateX(var(--shift, 0%)) rotateX(var(--tilt, 0deg))
    rotateZ(var(--turn, 0deg))
    scale3d(var(--scale, 1), var(--scale, 1), var(--scale, 1));
  transition: transform 0.75s ${EASE};
`;

/** One layer of the stack: a sheet of tinted glass with an abstract pattern. */
const Sheet = styled.div<{
  $open: boolean;
  $color: string;
  $kind: (typeof PATTERNS)[number];
}>`
  position: absolute;
  inset: 0;
  border-radius: ${theme.radius.md};
  border: 1.5px solid
    color-mix(in srgb, ${({ $color }) => $color} 70%, transparent);
  background:
    ${({ $kind, $color }) => pattern($kind, $color)},
    linear-gradient(
      135deg,
      color-mix(in srgb, ${({ $color }) => $color} 26%, rgba(13, 13, 20, 0.86)),
      color-mix(in srgb, ${({ $color }) => $color} 8%, rgba(10, 10, 15, 0.86))
    );
  box-shadow: 0 0 26px
    color-mix(in srgb, ${({ $color }) => $color} 22%, transparent);
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  transform: translateZ(
    ${({ $open }) => ($open ? "calc(var(--z) * 1cqw)" : "0px")}
  );
  transition:
    transform 0.75s ${EASE} var(--delay, 0s),
    opacity 0.35s ease var(--delay, 0s);
  pointer-events: none;
`;

/** A thin line through the stack with a pulse of light travelling down it. */
const Pulse = styled.span<{ $open: boolean; $color: string }>`
  position: absolute;
  left: var(--x);
  top: var(--y);
  width: 3px;
  margin-left: -1.5px;
  height: calc(var(--depth) * 1cqw);
  transform-origin: 50% 0;
  transform: translateZ(calc(var(--top) * 1cqw)) rotateX(-90deg);
  background:
    linear-gradient(
        to bottom,
        transparent,
        ${({ $color }) => $color},
        transparent
      )
      0 0 / 100% 38% no-repeat,
    color-mix(in srgb, ${({ $color }) => $color} 22%, transparent);
  box-shadow: 0 0 8px
    color-mix(in srgb, ${({ $color }) => $color} 60%, transparent);
  animation: ${flow} 1.7s linear infinite;
  animation-delay: var(--delay, 0s);
  animation-play-state: ${({ $open }) => ($open ? "running" : "paused")};
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  transition: opacity 0.3s ease ${({ $open }) => ($open ? "0.45s" : "0s")};
  pointer-events: none;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/** Names a layer. Turned back to face the viewer so it stays readable. */
const LayerLabel = styled.span<{ $open: boolean; $color: string }>`
  position: absolute;
  left: 100%;
  top: 100%;
  transform-origin: 0 0;
  transform: translateZ(
      ${({ $open }) => ($open ? "calc(var(--z) * 1cqw)" : "0px")}
    )
    rotateZ(calc(var(--turn, 0deg) * -1)) rotateX(calc(var(--tilt, 0deg) * -1))
    scale(calc(1 / var(--scale, 1))) translate(10px, -50%);
  padding: 2px 8px;
  line-height: 1.2;
  border-radius: ${theme.radius.full};
  border: 1px solid
    color-mix(in srgb, ${({ $color }) => $color} 75%, transparent);
  background: rgba(10, 10, 15, 0.88);
  color: ${theme.colors.text};
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
  white-space: nowrap;
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  transition:
    transform 0.75s ${EASE} var(--delay, 0s),
    opacity 0.3s ease
      ${({ $open }) => ($open ? "calc(var(--delay, 0s) + 0.3s)" : "0s")};
  pointer-events: none;
`;

const Frame = styled.div<{ $color: string; $layered: boolean }>`
  position: relative;
  z-index: 1;
  border-radius: ${theme.radius.md};
  background: #1a1a24;
  border: 3px solid #2a2a3a;
  overflow: hidden;
  transition:
    transform
      ${({ $layered }) => ($layered ? `0.75s ${EASE}` : "0.15s ease-out")},
    box-shadow 0.3s ease;
  will-change: transform;

  &:hover {
    box-shadow: 0 20px 60px ${({ $color }) => $color}30;
  }
`;

const TopBar = styled.div`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};
  height: 32px;
  padding: 0 ${theme.spacing.md};
  background: #20202c;
  border-bottom: 1px solid #2a2a3a;
`;

const Dot = styled.span<{ $color: string }>`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  opacity: 0.8;
`;

const AddressBar = styled.div`
  flex: 1;
  height: 18px;
  margin-left: ${theme.spacing.sm};
  border-radius: ${theme.radius.full};
  background: #16161f;
  font-size: 10px;
  line-height: 18px;
  color: ${theme.colors.textDim};
  padding: 0 ${theme.spacing.md};
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

const Viewport = styled.div`
  position: relative;
  /* One shape for every frame, so neighbouring cards line up. */
  aspect-ratio: 1.9;
  background: linear-gradient(180deg, #1e1e2e 0%, #16161f 100%);
`;

const ScreenshotImg = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
`;

const Placeholder = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr 3fr;
  gap: ${theme.spacing.md};
  padding: ${theme.spacing.lg};
`;

const Bar = styled.div`
  height: 10px;
  border-radius: 5px;
  background: linear-gradient(90deg, #2a2a3a 0%, #3a3a4a 50%, #2a2a3a 100%);
  background-size: 200px 100%;
  animation: ${shimmer} 1.5s infinite linear;
  margin-bottom: 10px;
`;

const Block = styled(Bar)`
  height: 64px;
  border-radius: ${theme.radius.sm};
`;

interface BrowserMockupProps {
  accentColor: string;
  name: string;
  index: number;
  url?: string;
  screenshotUrl?: string;
  /**
   * The project's stack, top layer first. When given, hovering explodes the
   * frame into one sheet per layer instead of just tilting it.
   */
  layers?: string[];
}

export default function BrowserMockup({
  accentColor,
  name,
  index,
  url,
  screenshotUrl,
  layers,
}: BrowserMockupProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const layered = !!layers && layers.length > 1;
  const count = layers?.length ?? 1;
  // Distances are in hundredths of the frame's width. Layers sit either side
  // of the middle, so the exploded stack stays centred where the frame was.
  const gap = layered ? Math.min(15, 42 / (count - 1)) : 0;
  const depthOf = (i: number) => ((count - 1) / 2 - i) * gap;

  const setPose = (dx: number, dy: number) => {
    const stack = stackRef.current;
    if (!stack) return;
    stack.style.setProperty("--tilt", `${POSE.tilt - dy * 8}deg`);
    stack.style.setProperty("--turn", `${POSE.turn + dx * 10}deg`);
  };

  const handleAreaMove = (e: React.PointerEvent) => {
    if (!layered || !open || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    setPose(
      (e.clientX - rect.left) / rect.width - 0.5,
      (e.clientY - rect.top) / rect.height - 0.5,
    );
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (layered) return;
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    frame.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 6}deg)`;
  };

  const handleMouseLeave = () => {
    if (layered) return;
    const frame = frameRef.current;
    if (frame) frame.style.transform = "rotateY(0deg) rotateX(0deg)";
  };

  const stackStyle = (
    open
      ? {
          "--tilt": `${POSE.tilt}deg`,
          "--turn": `${POSE.turn}deg`,
          "--scale": POSE.scale,
          "--shift": `${POSE.shift}%`,
        }
      : {}
  ) as CSSProperties;
  const vars = (values: Record<string, string | number>) =>
    values as CSSProperties;

  return (
    <HoverArea
      onPointerEnter={(e) => {
        if (layered && e.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (layered && e.pointerType === "mouse") setOpen(false);
      }}
      onPointerMove={handleAreaMove}
      onPointerDown={(e) => {
        if (layered && e.pointerType !== "mouse") setOpen((was) => !was);
      }}
    >
      <Wrapper $delay={index * 0.5}>
        <Glow $color={accentColor} />
        <Stack ref={stackRef} style={stackStyle}>
          {layered &&
            layers.slice(1).map((layer, i) => (
              <Sheet
                key={layer}
                $open={open}
                $color={accentColor}
                $kind={PATTERNS[i % PATTERNS.length]}
                style={vars({
                  "--z": depthOf(i + 1),
                  "--delay": `${(i + 1) * 0.05}s`,
                })}
              />
            ))}
          {layered &&
            [
              // Along the two edges nearest the viewer, where the gaps
              // between the sheets leave the lines in plain sight.
              { x: "0%", y: "30%", delay: 0 },
              { x: "0%", y: "68%", delay: -0.9 },
              { x: "30%", y: "100%", delay: -0.5 },
              { x: "66%", y: "100%", delay: -1.3 },
            ].map((line) => (
              <Pulse
                key={line.x + line.y}
                $open={open}
                $color={accentColor}
                style={vars({
                  "--x": line.x,
                  "--y": line.y,
                  "--top": depthOf(0),
                  "--depth": gap * (count - 1),
                  "--delay": `${line.delay}s`,
                })}
              />
            ))}
          <Frame
            ref={frameRef}
            $color={accentColor}
            $layered={layered}
            style={
              layered
                ? { transform: `translateZ(${open ? depthOf(0) : 0}cqw)` }
                : undefined
            }
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <TopBar>
              <Dot $color="#ef4444" />
              <Dot $color="#eab308" />
              <Dot $color="#22c55e" />
              <AddressBar>
                {url ? url.replace(/^https?:\/\//, "") : ""}
              </AddressBar>
            </TopBar>
            <Viewport>
              {screenshotUrl ? (
                <ScreenshotImg src={screenshotUrl} alt={`${name} screenshot`} />
              ) : (
                <Placeholder>
                  <div>
                    <Bar />
                    <Bar style={{ width: "70%" }} />
                    <Bar style={{ width: "85%" }} />
                    <Bar style={{ width: "60%" }} />
                  </div>
                  <div>
                    <Bar style={{ width: "40%" }} />
                    <Block />
                    <Bar style={{ width: "90%", marginTop: "16px" }} />
                    <Bar style={{ width: "75%" }} />
                  </div>
                </Placeholder>
              )}
            </Viewport>
          </Frame>
          {layered &&
            layers.map((layer, i) => (
              <LayerLabel
                key={layer}
                aria-hidden
                $open={open}
                $color={accentColor}
                style={vars({ "--z": depthOf(i), "--delay": `${i * 0.05}s` })}
              >
                {layer}
              </LayerLabel>
            ))}
        </Stack>
      </Wrapper>
    </HoverArea>
  );
}
