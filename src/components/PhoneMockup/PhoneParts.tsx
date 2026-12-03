"use client";

import styled from "styled-components";
import type { Platform } from "@/data/projects";

/**
 * Building blocks for a realistic phone: the front (screen side), the back
 * (camera side) and a plain outline used to give the 3D version thickness.
 *
 * Everything is sized from one CSS variable, `--phone-w` (the phone's width),
 * so a parent decides how big the phone is and all details scale with it.
 */

export type PhoneVariant = "ios" | "android";

/** Height of the phone as a multiple of its width. */
export const PHONE_ASPECT = 2.07;
/** Thickness of the phone as a fraction of its width. */
export const PHONE_THICKNESS = 0.085;

export function phoneVariant(platform: Platform, index: number): PhoneVariant {
  if (platform === "ios") return "ios";
  if (platform === "android") return "android";
  return index % 2 === 0 ? "ios" : "android";
}

/** One unit is 1% of the phone's width. */
const u = (n: number) => `calc(var(--u) * ${n})`;

/** Corner radius, metal band width and black bezel width, in units. */
export const PHONE_GEOMETRY = {
  ios: { radius: 17, band: 1.5, bezel: 2.4 },
  android: { radius: 12.5, band: 1.3, bezel: 1.9 },
} as const;

const Shell = styled.div<{ $v: PhoneVariant }>`
  --u: calc(var(--phone-w, 200px) / 100);
  position: relative;
  flex-shrink: 0;
  width: ${u(100)};
  height: ${u(100 * PHONE_ASPECT)};
  border-radius: ${({ $v }) => u(PHONE_GEOMETRY[$v].radius)};
`;

const MetalShell = styled(Shell)`
  background: linear-gradient(
    135deg,
    #a3a3af 0%,
    #3d3d46 13%,
    #1f1f25 38%,
    #2b2b33 62%,
    #585862 87%,
    #a9a9b5 100%
  );
  box-shadow:
    inset 0 0 0 ${u(0.3)} rgba(255, 255, 255, 0.12),
    0 0 0 ${u(0.2)} rgba(0, 0, 0, 0.85);
`;

const SideButton = styled.span<{
  $side: "left" | "right";
  $top: number;
  $height: number;
}>`
  position: absolute;
  ${({ $side }) => $side}: ${u(-0.9)};
  top: ${({ $top }) => u($top)};
  width: ${u(1.1)};
  height: ${({ $height }) => u($height)};
  border-radius: ${({ $side }) =>
    $side === "left"
      ? `${u(0.6)} 0 0 ${u(0.6)}`
      : `0 ${u(0.6)} ${u(0.6)} 0`};
  background: linear-gradient(
    ${({ $side }) => ($side === "left" ? "90deg" : "270deg")},
    #7b7b87 0%,
    #33333b 55%,
    #17171b 100%
  );
`;

/** Side buttons: which edge, distance from the top and length, in units. */
export const PHONE_BUTTONS: Record<
  PhoneVariant,
  { side: "left" | "right"; top: number; height: number }[]
> = {
  ios: [
    { side: "left", top: 37, height: 7 },
    { side: "left", top: 51, height: 13 },
    { side: "left", top: 67, height: 13 },
    { side: "right", top: 58, height: 21 },
  ],
  android: [
    { side: "right", top: 46, height: 10 },
    { side: "right", top: 61, height: 23 },
  ],
};

function Buttons({ variant }: { variant: PhoneVariant }) {
  return (
    <>
      {PHONE_BUTTONS[variant].map((b) => (
        <SideButton
          key={`${b.side}-${b.top}`}
          $side={b.side}
          $top={b.top}
          $height={b.height}
        />
      ))}
    </>
  );
}

/** Thin plastic breaks in the metal band, as on a real phone. */
const AntennaLines = styled.div<{ $v: PhoneVariant }>`
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  ${({ $v }) => {
    const band = u(PHONE_GEOMETRY[$v].band + 0.2);
    const cut = u(0.6);
    const ink = "linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5))";
    return `background:
      ${ink} left ${u(23)} top 0 / ${cut} ${band} no-repeat,
      ${ink} right ${u(23)} top 0 / ${cut} ${band} no-repeat,
      ${ink} left ${u(23)} bottom 0 / ${cut} ${band} no-repeat,
      ${ink} right ${u(23)} bottom 0 / ${cut} ${band} no-repeat,
      ${ink} left 0 top ${u(27)} / ${band} ${cut} no-repeat,
      ${ink} right 0 top ${u(27)} / ${band} ${cut} no-repeat,
      ${ink} left 0 bottom ${u(27)} / ${band} ${cut} no-repeat,
      ${ink} right 0 bottom ${u(27)} / ${band} ${cut} no-repeat;`;
  }}
`;

const Bezel = styled.div<{ $v: PhoneVariant }>`
  position: absolute;
  inset: ${({ $v }) => u(PHONE_GEOMETRY[$v].band)};
  border-radius: ${({ $v }) =>
    u(PHONE_GEOMETRY[$v].radius - PHONE_GEOMETRY[$v].band)};
  background: #020203;
  box-shadow: inset 0 0 0 ${u(0.25)} rgba(255, 255, 255, 0.08);
`;

const Earpiece = styled.div`
  position: absolute;
  top: ${u(0.85)};
  left: 50%;
  width: ${u(13)};
  height: ${u(0.6)};
  transform: translateX(-50%);
  border-radius: ${u(0.3)};
  background: #17171c;
  box-shadow: inset 0 ${u(0.15)} ${u(0.2)} rgba(0, 0, 0, 0.9);
`;

const Screen = styled.div<{ $v: PhoneVariant }>`
  position: absolute;
  inset: ${({ $v }) => u(PHONE_GEOMETRY[$v].bezel)};
  border-radius: ${({ $v }) =>
    u(
      PHONE_GEOMETRY[$v].radius -
        PHONE_GEOMETRY[$v].band -
        PHONE_GEOMETRY[$v].bezel,
    )};
  overflow: hidden;
  background: #0b0b10;
`;

const ScreenshotImg = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  object-fit: cover;
  object-position: top;
  user-select: none;
`;

const Splash = styled.div<{ $color: string }>`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${u(7)};
  background:
    radial-gradient(
      120% 70% at 50% 0%,
      ${({ $color }) => $color}66 0%,
      transparent 70%
    ),
    linear-gradient(180deg, #1b1b26 0%, #0d0d13 100%);
`;

const SplashIcon = styled.div<{ $color: string }>`
  display: grid;
  place-items: center;
  width: ${u(30)};
  height: ${u(30)};
  border-radius: ${u(7)};
  background: linear-gradient(
    145deg,
    ${({ $color }) => $color} 0%,
    ${({ $color }) => $color}99 100%
  );
  box-shadow: 0 ${u(4)} ${u(10)} ${({ $color }) => $color}55;
  color: #fff;
  font-size: ${u(13)};
  font-weight: 800;
  letter-spacing: ${u(-0.4)};
`;

const SplashName = styled.div`
  color: rgba(255, 255, 255, 0.92);
  font-size: ${u(7.5)};
  font-weight: 700;
  letter-spacing: ${u(-0.1)};
`;

const Island = styled.div`
  position: absolute;
  z-index: 3;
  top: ${u(2.6)};
  left: 50%;
  width: ${u(29)};
  height: ${u(8.4)};
  transform: translateX(-50%);
  border-radius: ${u(4.2)};
  background: #000;

  &::after {
    content: "";
    position: absolute;
    top: 50%;
    right: ${u(2.5)};
    width: ${u(3.2)};
    height: ${u(3.2)};
    transform: translateY(-50%);
    border-radius: 50%;
    background: radial-gradient(
      circle at 35% 35%,
      #45558c 0%,
      #161c33 38%,
      #05060a 72%
    );
    box-shadow: 0 0 0 ${u(0.3)} #0e0e13;
  }
`;

const PunchHole = styled.div`
  position: absolute;
  z-index: 3;
  top: ${u(3.2)};
  left: 50%;
  width: ${u(4.6)};
  height: ${u(4.6)};
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(
    circle at 38% 36%,
    #3c4a78 0%,
    #10131f 36%,
    #000 70%
  );
  box-shadow: 0 0 0 ${u(0.5)} #000;
`;

const HomeBar = styled.div<{ $v: PhoneVariant }>`
  position: absolute;
  z-index: 3;
  bottom: ${u(1.9)};
  left: 50%;
  width: ${({ $v }) => u($v === "ios" ? 33 : 25)};
  height: ${({ $v }) => u($v === "ios" ? 1.2 : 0.9)};
  transform: translateX(-50%);
  border-radius: ${u(0.6)};
  background: rgba(255, 255, 255, ${({ $v }) => ($v === "ios" ? 0.75 : 0.55)});
  box-shadow: 0 0 ${u(0.6)} rgba(0, 0, 0, 0.35);
`;

/** Reflection on the glass. `--glare-x` lets a parent slide it on tilt. */
const Glare = styled.div`
  position: absolute;
  z-index: 4;
  inset: 0 -40%;
  pointer-events: none;
  background: linear-gradient(
    112deg,
    rgba(255, 255, 255, 0) 18%,
    rgba(255, 255, 255, 0.17) 30%,
    rgba(255, 255, 255, 0.05) 40%,
    rgba(255, 255, 255, 0) 52%,
    rgba(255, 255, 255, 0) 80%,
    rgba(255, 255, 255, 0.05) 100%
  );
  transform: translateX(var(--glare-x, 0%));
  transition: transform 0.2s ease-out;
`;

const ScreenEdge = styled.div`
  position: absolute;
  z-index: 5;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 0 ${u(1.6)} rgba(0, 0, 0, 0.55);
`;

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const letters =
    words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 1);
  return letters.toUpperCase();
}

interface PhoneFrontProps {
  variant: PhoneVariant;
  name: string;
  accentColor: string;
  screenshotUrl?: string;
  /** Side buttons. The 3D version draws them on its edge instead. */
  buttons?: boolean;
}

export function PhoneFront({
  variant,
  name,
  accentColor,
  screenshotUrl,
  buttons = true,
}: PhoneFrontProps) {
  return (
    <MetalShell $v={variant}>
      {buttons && <Buttons variant={variant} />}
      <Bezel $v={variant}>
        {variant === "ios" && <Earpiece />}
        <Screen $v={variant}>
          {screenshotUrl ? (
            <ScreenshotImg
              src={screenshotUrl}
              alt={`${name} screenshot`}
              draggable={false}
            />
          ) : (
            <Splash $color={accentColor}>
              <SplashIcon $color={accentColor}>{initials(name)}</SplashIcon>
              <SplashName>{name}</SplashName>
            </Splash>
          )}
          {variant === "ios" ? <Island /> : <PunchHole />}
          <HomeBar $v={variant} />
          <Glare />
          <ScreenEdge />
        </Screen>
      </Bezel>
      <AntennaLines $v={variant} />
    </MetalShell>
  );
}

const BackGlass = styled.div<{ $v: PhoneVariant; $color: string }>`
  position: absolute;
  inset: ${({ $v }) => u(PHONE_GEOMETRY[$v].band)};
  border-radius: ${({ $v }) =>
    u(PHONE_GEOMETRY[$v].radius - PHONE_GEOMETRY[$v].band)};
  overflow: hidden;
  background:
    linear-gradient(
      108deg,
      rgba(255, 255, 255, 0.2) 0%,
      rgba(255, 255, 255, 0) 28%,
      rgba(255, 255, 255, 0) 68%,
      rgba(255, 255, 255, 0.07) 100%
    ),
    linear-gradient(
      160deg,
      color-mix(in srgb, ${({ $color }) => $color} 58%, #24242c) 0%,
      color-mix(in srgb, ${({ $color }) => $color} 26%, #0c0c11) 100%
    );
  box-shadow: inset 0 0 0 ${u(0.3)} rgba(255, 255, 255, 0.1);
`;

const Lens = styled.span<{ $size: number; $left: number; $top: number }>`
  position: absolute;
  left: ${({ $left }) => u($left)};
  top: ${({ $top }) => u($top)};
  width: ${({ $size }) => u($size)};
  height: ${({ $size }) => u($size)};
  border-radius: 50%;
  background: radial-gradient(
    circle at 36% 34%,
    #5466a6 0%,
    #1a2140 22%,
    #07080d 46%,
    #020203 62%,
    #2a2a31 66%,
    #0c0c10 100%
  );
  box-shadow:
    0 0 0 ${u(0.5)} rgba(255, 255, 255, 0.14),
    0 ${u(0.6)} ${u(1.4)} rgba(0, 0, 0, 0.6);
`;

const Flash = styled.span<{ $left: number; $top: number }>`
  position: absolute;
  left: ${({ $left }) => u($left)};
  top: ${({ $top }) => u($top)};
  width: ${u(5)};
  height: ${u(5)};
  border-radius: 50%;
  background: radial-gradient(circle at 40% 40%, #fff7d6 0%, #d9c98f 55%, #7a6f4a 100%);
  box-shadow: 0 0 0 ${u(0.4)} rgba(0, 0, 0, 0.35);
`;

const CameraSquare = styled.div`
  position: absolute;
  left: ${u(4.5)};
  top: ${u(4.5)};
  width: ${u(44)};
  height: ${u(44)};
  border-radius: ${u(12)};
  background: linear-gradient(
    150deg,
    rgba(255, 255, 255, 0.2) 0%,
    rgba(255, 255, 255, 0.04) 45%,
    rgba(0, 0, 0, 0.25) 100%
  );
  box-shadow:
    inset 0 0 0 ${u(0.3)} rgba(255, 255, 255, 0.16),
    0 ${u(0.8)} ${u(2)} rgba(0, 0, 0, 0.45);
`;

const CameraBar = styled.div`
  position: absolute;
  left: ${u(5)};
  right: ${u(5)};
  top: ${u(13)};
  height: ${u(21)};
  border-radius: ${u(10.5)};
  background: linear-gradient(180deg, #17171c 0%, #050507 100%);
  box-shadow:
    inset 0 0 0 ${u(0.3)} rgba(255, 255, 255, 0.14),
    0 ${u(0.8)} ${u(2)} rgba(0, 0, 0, 0.5);
`;

const BackName = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  top: 56%;
  text-align: center;
  color: rgba(255, 255, 255, 0.62);
  font-size: ${u(6)};
  font-weight: 600;
  letter-spacing: ${u(1.1)};
  text-transform: uppercase;
  text-shadow: 0 ${u(0.2)} ${u(0.3)} rgba(0, 0, 0, 0.45);
`;

interface PhoneBackProps {
  variant: PhoneVariant;
  name: string;
  accentColor: string;
}

/** The back of the phone, tinted in the app's colour like a case. */
export function PhoneBack({ variant, name, accentColor }: PhoneBackProps) {
  return (
    <MetalShell $v={variant}>
      <BackGlass $v={variant} $color={accentColor}>
        {variant === "ios" ? (
          <CameraSquare>
            <Lens $size={17} $left={4} $top={4} />
            <Lens $size={17} $left={4} $top={23} />
            <Lens $size={17} $left={23} $top={13.5} />
            <Flash $left={28.5} $top={3.5} />
          </CameraSquare>
        ) : (
          <CameraBar>
            <Lens $size={13} $left={6} $top={4} />
            <Lens $size={13} $left={22} $top={4} />
            <Flash $left={72} $top={8} />
          </CameraBar>
        )}
        <BackName>{name}</BackName>
      </BackGlass>
      <AntennaLines $v={variant} />
    </MetalShell>
  );
}

/** Plain outline of the phone, stacked in layers to fake thickness. */
export function PhoneEdge({
  variant,
  color,
}: {
  variant: PhoneVariant;
  color: string;
}) {
  return <Shell $v={variant} style={{ background: color }} />;
}
