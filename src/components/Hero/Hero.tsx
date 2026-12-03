'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styled, { keyframes } from 'styled-components';
import { motion } from 'framer-motion';
import { palette, theme } from '@/lib/theme';
import { PrimaryButton, SecondaryButton } from '@/components/shared/Button.styles';
import MobiusShowcase from '@/components/MobiusShowcase/MobiusShowcase';
import { mobileProjects } from '@/data/projects';
import { IN_DYSTOPIA, useLook, type Look } from '@/lib/look';

/** Typed without the ring; it lands on the A as the intro's last beat. */
const NAME = 'Emil Akerman';
const REAL_NAME = 'Emil Åkerman';
const RING_INDEX = NAME.indexOf('A');
const SUBTITLE = 'Full-Stack & Mobile Developer';

/**
 * The intro plays once per page load: flashing dots, the name typed out, the
 * subtitle typed out, the buttons drawn in, then the ring dropped onto the A.
 * "done" retires the caret.
 */
type Phase = 'dots' | 'name' | 'subtitle' | 'buttons' | 'ring' | 'done';

const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace';
const AMBER = '#ff9a2e';
const SIGNAL_RED = '#ff4a30';

/** The three colours the name's gradient runs through, per look. */
const NAME_STOPS: Record<Look, [string, string, string]> = {
  aurora: [palette.aurora.text, palette.aurora.accent, palette.aurora.accentLight],
  dystopia: ['#fff3e0', AMBER, SIGNAL_RED],
};

/** The colour of the name's gradient at a point, so the ring matches it. */
function nameGradientAt(
  stops: readonly string[],
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const rgb = stops.map((hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  });
  // A 135deg CSS gradient runs from the top-left corner to the bottom-right.
  const along = ((x - width / 2) + (y - height / 2)) / (width + height) + 0.5;
  const t = Math.min(1, Math.max(0, along)) * 2;
  const from = rgb[t < 1 ? 0 : 1];
  const to = rgb[t < 1 ? 1 : 2];
  const k = t < 1 ? t : t - 1;
  const mix = from.map((c, i) => Math.round(c + (to[i] - c) * k));
  return `rgb(${mix.join(', ')})`;
}

const pulse = keyframes`
  0%, 100% { opacity: 0.4; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(1.05); }
`;

const dotFlash = keyframes`
  0%, 100% { opacity: 0.18; transform: translateY(0) scale(0.85); }
  40% { opacity: 1; transform: translateY(-18%) scale(1); }
`;

const caretBlink = keyframes`
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
`;

const HeroSection = styled.section`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: ${theme.spacing['4xl']} ${theme.spacing.lg};
  position: relative;
  overflow: hidden;

  /* Screen static over the backdrop, under the text. */
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    display: none;
    background:
      repeating-linear-gradient(to bottom, rgba(0, 0, 0, 0.22) 0 1px, transparent 1px 3px),
      radial-gradient(ellipse 75% 75% at 50% 50%, transparent 50%, rgba(0, 0, 0, 0.5) 100%);
    pointer-events: none;
  }

  ${IN_DYSTOPIA}::after {
    display: block;
  }
`;

const BackgroundGlow = styled.div`
  position: absolute;
  width: 600px;
  height: 600px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, transparent 70%);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation: ${pulse} 6s ease-in-out infinite;
  pointer-events: none;

  ${IN_DYSTOPIA} {
    background: radial-gradient(circle, rgba(255, 64, 28, 0.17) 0%, transparent 70%);
  }
`;

/** Darkens the middle of the backdrop so the text stays easy to read. */
const Scrim = styled.div`
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse 42% 34% at 50% 50%,
    rgba(10, 10, 15, 0.82) 0%,
    rgba(10, 10, 15, 0.5) 55%,
    transparent 100%
  );
  pointer-events: none;

  ${IN_DYSTOPIA} {
    background: radial-gradient(
      ellipse 44% 36% at 50% 50%,
      rgba(7, 5, 5, 0.86) 0%,
      rgba(7, 5, 5, 0.55) 55%,
      transparent 100%
    );
  }
`;

const tagBlink = keyframes`
  0%, 60% { opacity: 1; }
  61%, 100% { opacity: 0.2; }
`;

/** A status line above the name. Only the dystopia look shows it. */
const Tag = styled.div<{ $confirmed: boolean }>`
  display: none;
  position: relative;
  z-index: 1;
  margin-bottom: ${theme.spacing.md};
  font-family: ${MONO};
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: ${({ $confirmed }) => ($confirmed ? AMBER : 'rgba(255, 154, 46, 0.6)')};
  transition: color 0.3s ease;

  &::before {
    content: '';
    display: inline-block;
    width: 7px;
    height: 7px;
    margin-right: 10px;
    border-radius: 50%;
    background: ${SIGNAL_RED};
    box-shadow: 0 0 8px ${SIGNAL_RED};
    animation: ${({ $confirmed }) => ($confirmed ? 'none' : tagBlink)} 0.7s steps(1) infinite;
  }

  ${IN_DYSTOPIA} {
    display: block;
  }
`;

const GradientName = styled.h1`
  position: relative;
  z-index: 1;
  font-size: clamp(40px, 8vw, 72px);
  font-weight: 800;
  letter-spacing: -2px;
  background: linear-gradient(135deg, ${NAME_STOPS.aurora[0]} 0%, ${NAME_STOPS.aurora[1]} 50%, ${NAME_STOPS.aurora[2]} 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  line-height: 1.1;
  margin-bottom: ${theme.spacing.md};
  /* Room above the letters so the ring on the Å is inside the gradient. */
  padding-top: 0.2em;
  margin-top: -0.2em;

  ${IN_DYSTOPIA} {
    font-size: clamp(30px, 7.2vw, 66px);
    letter-spacing: 0.03em;
    text-transform: uppercase;
    background-image: linear-gradient(
      135deg,
      ${NAME_STOPS.dystopia[0]} 0%,
      ${NAME_STOPS.dystopia[1]} 50%,
      ${NAME_STOPS.dystopia[2]} 100%
    );
    /* A misregistered print: red and cyan ghosts either side. */
    filter: drop-shadow(2px 0 0 rgba(255, 58, 36, 0.45))
      drop-shadow(-2px 0 0 rgba(70, 220, 255, 0.2));
  }
`;

/** Sits at the A's origin without taking any width. */
const RingSlot = styled.span`
  display: inline-block;
  width: 0;
  white-space: nowrap;
`;

/**
 * A real "Å" laid exactly over the typed "A", clipped so only its ring shows.
 * Once it has landed, the letter itself is swapped for a real "Å".
 */
const RingDrop = styled(motion.span)`
  display: inline-block;
  -webkit-text-fill-color: currentColor;
  clip-path: inset(-1em -0.4em 84% -0.4em);
  transform-origin: 50% 6%;
  pointer-events: none;
`;

const Subtitle = styled.p`
  position: relative;
  z-index: 1;
  font-size: clamp(18px, 3vw, 24px);
  color: ${theme.colors.textMuted};
  font-weight: 400;
  margin-bottom: ${theme.spacing['2xl']};

  ${IN_DYSTOPIA} {
    font-family: ${MONO};
    font-size: clamp(11px, 1.9vw, 15px);
    font-weight: 500;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(255, 154, 46, 0.88);
  }
`;

/**
 * Letters that have not been typed yet. They keep their space, so the line
 * stays centred and nothing shifts while the text is typed.
 */
const Untyped = styled.span`
  visibility: hidden;
`;

/** Takes no width, so it never pushes the letters around. */
const Caret = styled.span<{ $blink: boolean; $gone: boolean }>`
  position: relative;
  display: inline-block;
  width: 0;
  height: 1em;
  vertical-align: baseline;
  opacity: ${({ $gone }) => ($gone ? 0 : 1)};
  transition: opacity 0.5s ease;

  &::after {
    content: '';
    position: absolute;
    left: 0.06em;
    bottom: -0.12em;
    width: 0.055em;
    min-width: 2px;
    height: 1.02em;
    border-radius: 1px;
    background: ${theme.colors.accentLight};
    box-shadow: 0 0 12px rgba(129, 140, 248, 0.7);
    animation: ${({ $blink }) => ($blink ? caretBlink : 'none')} 0.9s steps(1) infinite;
  }

  ${IN_DYSTOPIA}::after {
    border-radius: 0;
    background: ${AMBER};
    box-shadow: 0 0 12px rgba(255, 154, 46, 0.8);
  }

  /* A terminal's block cursor after the subtitle. */
  html[data-look='dystopia'] ${Subtitle} &::after {
    left: 0.15em;
    width: 0.6em;
    opacity: 0.9;
  }
`;

const Dots = styled.span<{ $on: boolean }>`
  position: absolute;
  inset: 0.2em 0 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.2em;
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  transition: opacity 0.25s ease;
  pointer-events: none;
`;

const Dot = styled.span<{ $index: number }>`
  width: 0.19em;
  height: 0.19em;
  border-radius: 50%;
  background: ${theme.colors.accentLight};
  box-shadow: 0 0 14px rgba(129, 140, 248, 0.6);
  animation: ${dotFlash} 0.9s ease-in-out infinite;
  animation-delay: ${({ $index }) => $index * 0.16}s;

  ${IN_DYSTOPIA} {
    border-radius: 0;
    background: ${AMBER};
    box-shadow: 0 0 14px rgba(255, 154, 46, 0.7);
  }
`;

const ButtonGroup = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  gap: ${theme.spacing.md};
  flex-wrap: wrap;
  justify-content: center;
`;

const ButtonSlot = styled.span`
  position: relative;
  display: inline-flex;
`;

/** The real button, hidden until its outline has been drawn. */
const ButtonReveal = styled.span<{ $on: boolean }>`
  display: inline-flex;
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  pointer-events: ${({ $on }) => ($on ? 'auto' : 'none')};
  transition: opacity 0.45s ease;
`;

const Outline = styled.svg<{ $fade: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  opacity: ${({ $fade }) => ($fade ? 0 : 1)};
  transition: opacity 0.5s ease 0.1s;
  filter: drop-shadow(0 0 6px rgba(129, 140, 248, 0.55));

  ${IN_DYSTOPIA} {
    filter: drop-shadow(0 0 6px rgba(255, 154, 46, 0.65));
  }
`;

/** In the dystopia look the buttons become square terminal keys. */
const terminalKey = `
  font-family: ${MONO};
  font-size: 13px;
  letter-spacing: 2px;
  text-transform: uppercase;
  border-radius: 2px;
`;

const HeroPrimary = styled(PrimaryButton)`
  ${IN_DYSTOPIA} {
    ${terminalKey}
    background: ${AMBER};
    color: #0b0705;
    font-weight: 700;

    &::before {
      content: '▸';
    }

    &:hover {
      background: #ffb65c;
      box-shadow: 0 8px 30px rgba(255, 120, 30, 0.45);
    }
  }
`;

const HeroSecondary = styled(SecondaryButton)`
  ${IN_DYSTOPIA} {
    ${terminalKey}
    background: rgba(10, 6, 5, 0.55);
    color: ${AMBER};
    border-color: rgba(255, 154, 46, 0.5);

    &:hover {
      border-color: ${SIGNAL_RED};
      color: #ffd2a8;
      box-shadow: 0 0 22px rgba(255, 74, 48, 0.3);
    }
  }
`;

/** A button whose outline is drawn like a pen stroke before it fills in. */
function DrawnButton({
  draw,
  instant,
  delay,
  look,
  children,
}: {
  draw: boolean;
  instant: boolean;
  delay: number;
  look: Look;
  children: ReactNode;
}) {
  const slotRef = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;
    const observer = new ResizeObserver(() => {
      setSize({ w: slot.offsetWidth, h: slot.offsetHeight });
    });
    observer.observe(slot);
    return () => observer.disconnect();
  }, []);

  const inset = 0.75;
  return (
    <ButtonSlot ref={slotRef}>
      <ButtonReveal $on={drawn || instant} data-hero-hidden>
        {children}
      </ButtonReveal>
      {size && draw && !instant && (
        <Outline $fade={drawn} aria-hidden>
          <motion.rect
            x={inset}
            y={inset}
            width={size.w - inset * 2}
            height={size.h - inset * 2}
            rx={look === 'dystopia' ? 2 : (size.h - inset * 2) / 2}
            fill="none"
            stroke={look === 'dystopia' ? AMBER : palette.aurora.accentLight}
            strokeWidth={1.5}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.75, delay, ease: 'easeInOut' }}
            onAnimationComplete={() => setDrawn(true)}
          />
        </Outline>
      )}
    </ButtonSlot>
  );
}

/** A typist's rhythm: uneven, with a beat after each word. */
function keyDelay(char: string, base: number) {
  const pause = char === ' ' ? base * 1.4 : 0;
  return base * (0.6 + Math.random() * 0.9) + pause;
}

function HeroText({ look }: { look: Look }) {
  const [phase, setPhase] = useState<Phase>('dots');
  const [nameCount, setNameCount] = useState(0);
  const [subtitleCount, setSubtitleCount] = useState(0);
  /** Visitors who ask for less motion get the finished hero straight away. */
  const [instant, setInstant] = useState(false);
  const [ringColor, setRingColor] = useState<string>(palette.aurora.accent);
  /** True once the ring is in place and the A has become a real Å. */
  const [ringLanded, setRingLanded] = useState(false);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const letterRef = useRef<HTMLSpanElement>(null);
  const lookRef = useRef(look);
  useEffect(() => {
    lookRef.current = look;
  }, [look]);

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(window.setTimeout(resolve, ms));
      });

    const play = async () => {
      await wait(0);
      if (cancelled) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setNameCount(NAME.length);
        setSubtitleCount(SUBTITLE.length);
        setInstant(true);
        setRingLanded(true);
        setPhase('done');
        return;
      }

      await wait(950);
      if (cancelled) return;
      setPhase('name');
      await wait(200);
      for (let i = 1; i <= NAME.length; i++) {
        await wait(keyDelay(NAME[i - 1], 72));
        if (cancelled) return;
        setNameCount(i);
      }

      await wait(300);
      if (cancelled) return;
      setPhase('subtitle');
      for (let i = 1; i <= SUBTITLE.length; i++) {
        await wait(keyDelay(SUBTITLE[i - 1], 30));
        if (cancelled) return;
        setSubtitleCount(i);
      }

      await wait(250);
      if (cancelled) return;
      setPhase('buttons');
      await wait(1500);
      if (cancelled) return;
      const name = nameRef.current?.getBoundingClientRect();
      const letter = letterRef.current?.getBoundingClientRect();
      if (name && letter) {
        setRingColor(
          nameGradientAt(
            NAME_STOPS[lookRef.current],
            letter.left + letter.width / 2 - name.left,
            letter.top - name.top,
            name.width,
            name.height,
          ),
        );
      }
      setPhase('ring');
      await wait(2400);
      if (cancelled) return;
      setPhase('done');
    };
    play();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const typingName = phase === 'name';
  const typingSubtitle = phase === 'subtitle';
  const afterTyping = phase === 'buttons' || phase === 'ring' || phase === 'done';
  const caretOnSubtitle = typingSubtitle || afterTyping;
  const drawButtons = afterTyping;
  const typedName = NAME.slice(0, nameCount);

  return (
    <>
      <Tag aria-hidden $confirmed={phase !== 'dots' && phase !== 'name'}>
        {phase === 'dots' || phase === 'name' ? 'Scanning subject' : 'Identity confirmed'}
      </Tag>
      <GradientName ref={nameRef} aria-label={REAL_NAME}>
        <span aria-hidden>
          {typedName.slice(0, RING_INDEX)}
          {phase === 'ring' && !ringLanded && (
            <RingSlot>
              <RingDrop
                style={{ color: ringColor }}
                initial={{ y: '-0.75em', scale: 0.4, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 240, damping: 13, mass: 0.9 }}
                onAnimationComplete={() => setRingLanded(true)}
              >
                Å
              </RingDrop>
            </RingSlot>
          )}
          {nameCount > RING_INDEX && (
            <span ref={letterRef}>{ringLanded ? 'Å' : 'A'}</span>
          )}
          {typedName.slice(RING_INDEX + 1)}
        </span>
        {typingName && (
          <Caret aria-hidden $blink={nameCount === NAME.length} $gone={false} />
        )}
        <Untyped aria-hidden data-hero-hidden>
          {REAL_NAME.slice(nameCount)}
        </Untyped>
        <Dots aria-hidden data-hero-dots $on={phase === 'dots'}>
          <Dot $index={0} />
          <Dot $index={1} />
          <Dot $index={2} />
        </Dots>
      </GradientName>
      <Subtitle aria-label={SUBTITLE}>
        <span aria-hidden>{SUBTITLE.slice(0, subtitleCount)}</span>
        {caretOnSubtitle && !instant && (
          <Caret
            aria-hidden
            $blink={!typingSubtitle || subtitleCount === SUBTITLE.length}
            $gone={phase === 'done'}
          />
        )}
        <Untyped aria-hidden data-hero-hidden>
          {SUBTITLE.slice(subtitleCount)}
        </Untyped>
      </Subtitle>
      <ButtonGroup>
        <DrawnButton draw={drawButtons} instant={instant} delay={0} look={look}>
          <HeroPrimary href="#projects">View Projects</HeroPrimary>
        </DrawnButton>
        <DrawnButton draw={drawButtons} instant={instant} delay={0.25} look={look}>
          <HeroSecondary href="#contact">Get in Touch</HeroSecondary>
        </DrawnButton>
      </ButtonGroup>
      {/* Without JavaScript the intro cannot run, so show everything. */}
      <noscript>
        <style>{`[data-hero-hidden]{visibility:visible!important;opacity:1!important;pointer-events:auto!important}[data-hero-dots]{display:none!important}`}</style>
      </noscript>
    </>
  );
}

export default function Hero() {
  // Null on the server: the backdrop is drawn in the browser anyway, and it
  // has to know which look this page load picked.
  const look = useLook();

  return (
    <HeroSection id="hero">
      <BackgroundGlow />
      {look && <MobiusShowcase projects={mobileProjects} backdrop look={look} />}
      <Scrim />
      <HeroText look={look ?? 'aurora'} />
    </HeroSection>
  );
}
