'use client';

import { useState } from 'react';
import styled from 'styled-components';
import { AnimatePresence, motion } from 'framer-motion';
import { theme } from '@/lib/theme';
import { useLook, type Look } from '@/lib/look';
import { SectionWrapper, SectionTitle } from '@/components/shared/Section';
import AnimatedReveal from '@/components/shared/AnimatedReveal';
import ProjectCard from './ProjectCard';
import WebProjectCard from './WebProjectCard';
import MobiusShowcase from '@/components/MobiusShowcase/MobiusShowcase';
import { mobileProjects, webProjects } from '@/data/projects';

const SubTitle = styled.h3`
  font-size: ${theme.fontSize.small};
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 2px;
  color: ${theme.colors.textDim};
  margin-bottom: ${theme.spacing.xl};
`;

const Group = styled.div`
  & + & {
    margin-top: ${theme.spacing['3xl']};
  }
`;

const ProjectGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-auto-rows: 1fr;
  gap: ${theme.spacing.xl};

  @media (max-width: ${theme.breakpoints.lg}) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: ${theme.breakpoints.sm}) {
    grid-template-columns: 1fr;
  }
`;

const WebGrid = styled.div<{ $columns: number }>`
  display: grid;
  grid-template-columns: repeat(${({ $columns }) => $columns}, 1fr);
  grid-auto-rows: 1fr;
  gap: ${theme.spacing.xl};

  @media (max-width: ${theme.breakpoints.lg}) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: ${theme.breakpoints.md}) {
    grid-template-columns: 1fr;
  }
`;

const LoopHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.md};
  margin-bottom: ${theme.spacing.xl};
`;

const LoopTitle = styled(SubTitle)`
  margin-bottom: 0;
`;

const LoopCount = styled.span`
  font-size: ${theme.fontSize.xs};
  font-weight: 600;
  letter-spacing: 1px;
  color: ${theme.colors.textDim};
`;

const ArrowButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 1px solid ${theme.colors.borderLight};
  border-radius: ${theme.radius.full};
  background: ${theme.colors.bgCard};
  color: ${theme.colors.textMuted};
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;

  &:hover {
    border-color: ${theme.colors.accent};
    color: ${theme.colors.accentLight};
    transform: translateX(var(--nudge));
  }

  &:focus-visible {
    outline: 2px solid ${theme.colors.accentLight};
    outline-offset: 2px;
  }
`;

/** Holds the strip's place while the page loads, so nothing below jumps. */
const LoopSlot = styled.div`
  min-height: calc(clamp(384px, 50vw, 651px) + 108px);
`;

const LOOP_TITLES: Record<Look, string> = {
  aurora: 'The Loop',
  dystopia: 'The Loop // 2099',
};

/**
 * The Möbius strip, one version at a time. It opens on the version that
 * matches the site's look; the arrow beside the heading swaps to the other.
 */
function Loop() {
  const siteLook = useLook();
  // Remembers which site look the visitor flipped away from, so changing the
  // look in the footer goes back to showing the matching version first.
  const [flippedFor, setFlippedFor] = useState<Look | null>(null);

  const first = siteLook ?? 'aurora';
  const flipped = siteLook !== null && flippedFor === siteLook;
  const second: Look = first === 'aurora' ? 'dystopia' : 'aurora';
  const shown = flipped ? second : first;
  // The second version sits to the right of the first.
  const from = flipped ? 1 : -1;

  return (
    <Group>
      <AnimatedReveal>
        <LoopHeader>
          <LoopTitle>{LOOP_TITLES[shown]}</LoopTitle>
          <ArrowButton
            type="button"
            aria-label={`Show the other version: ${LOOP_TITLES[flipped ? first : second]}`}
            style={{ '--nudge': flipped ? '-2px' : '2px' } as React.CSSProperties}
            onClick={() => setFlippedFor(flipped ? null : siteLook)}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
              <path
                d={flipped ? 'M12 7H2M6 3L2 7l4 4' : 'M2 7h10M8 3l4 4-4 4'}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </ArrowButton>
          <LoopCount aria-hidden>{flipped ? '2 / 2' : '1 / 2'}</LoopCount>
        </LoopHeader>
      </AnimatedReveal>
      <LoopSlot>
        <AnimatePresence mode="wait" initial={false}>
          {siteLook && (
            <motion.div
              key={shown}
              initial={{ opacity: 0, x: from * 90 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: from * 90 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              <MobiusShowcase projects={mobileProjects} look={shown} />
            </motion.div>
          )}
        </AnimatePresence>
      </LoopSlot>
    </Group>
  );
}

// Two columns when that fills every row (2 or 4 web apps), otherwise three.
const webColumns =
  webProjects.length % 3 !== 0 && webProjects.length % 2 === 0 ? 2 : 3;

export default function Projects() {
  return (
    <SectionWrapper id="projects">
      <AnimatedReveal>
        <SectionTitle>Projects</SectionTitle>
      </AnimatedReveal>

      <Group>
        <AnimatedReveal>
          <SubTitle>Web Apps</SubTitle>
        </AnimatedReveal>
        <WebGrid $columns={webColumns}>
          {webProjects.map((project, i) => (
            <AnimatedReveal key={project.id} delay={i * 0.1}>
              <WebProjectCard project={project} index={i} />
            </AnimatedReveal>
          ))}
        </WebGrid>
      </Group>

      <Group>
        <AnimatedReveal>
          <SubTitle>Mobile Apps</SubTitle>
        </AnimatedReveal>
        <ProjectGrid>
          {mobileProjects.map((project, i) => (
            <AnimatedReveal key={project.id} delay={i * 0.1}>
              <ProjectCard project={project} index={i} />
            </AnimatedReveal>
          ))}
        </ProjectGrid>
      </Group>

      <Loop />
    </SectionWrapper>
  );
}
