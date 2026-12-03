"use client";

import { useRef } from "react";
import styled, { keyframes } from "styled-components";
import { theme } from "@/lib/theme";
import type { Platform } from "@/data/projects";
import { PhoneFront, phoneVariant } from "./PhoneParts";

const float = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-12px); }
`;

const shadowPulse = keyframes`
  0%, 100% { transform: scale(1); opacity: 0.75; }
  50% { transform: scale(0.86); opacity: 0.5; }
`;

const Wrapper = styled.div`
  --phone-w: 200px;
  position: relative;
  padding-bottom: ${theme.spacing.lg};

  @media (max-width: ${theme.breakpoints.sm}) {
    --phone-w: 170px;
  }
`;

const Floater = styled.div<{ $delay: number }>`
  position: relative;
  perspective: 900px;
  animation: ${float} 6s ease-in-out infinite;
  animation-delay: ${({ $delay }) => $delay}s;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Glow = styled.div<{ $color: string }>`
  position: absolute;
  inset: -24px;
  border-radius: 60px;
  background: radial-gradient(
    ellipse at center,
    ${({ $color }) => $color}26 0%,
    transparent 70%
  );
  pointer-events: none;
`;

const Tilt = styled.div<{ $color: string }>`
  position: relative;
  filter: drop-shadow(0 22px 26px rgba(0, 0, 0, 0.55));
  transition:
    transform 0.2s ease-out,
    filter 0.3s ease;
  will-change: transform;

  &:hover {
    filter: drop-shadow(0 26px 34px ${({ $color }) => $color}40);
  }
`;

const FloorShadow = styled.div<{ $delay: number }>`
  position: absolute;
  left: 12%;
  right: 12%;
  bottom: 0;
  height: 16px;
  border-radius: 50%;
  background: radial-gradient(
    ellipse at center,
    rgba(0, 0, 0, 0.6) 0%,
    transparent 70%
  );
  animation: ${shadowPulse} 6s ease-in-out infinite;
  animation-delay: ${({ $delay }) => $delay}s;
  pointer-events: none;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

interface PhoneMockupProps {
  platform: Platform;
  accentColor: string;
  name: string;
  index: number;
  screenshotUrl?: string;
}

export default function PhoneMockup({
  platform,
  accentColor,
  name,
  index,
  screenshotUrl,
}: PhoneMockupProps) {
  const tiltRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    const el = tiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 10}deg)`;
    el.style.setProperty("--glare-x", `${x * 45}%`);
  };

  const handleMouseLeave = () => {
    const el = tiltRef.current;
    if (!el) return;
    el.style.transform = "rotateY(0deg) rotateX(0deg)";
    el.style.setProperty("--glare-x", "0%");
  };

  const delay = index * 0.5;

  return (
    <Wrapper>
      <Floater $delay={delay}>
        <Glow $color={accentColor} />
        <Tilt
          ref={tiltRef}
          $color={accentColor}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <PhoneFront
            variant={phoneVariant(platform, index)}
            name={name}
            accentColor={accentColor}
            screenshotUrl={screenshotUrl}
          />
        </Tilt>
      </Floater>
      <FloorShadow $delay={delay} />
    </Wrapper>
  );
}
