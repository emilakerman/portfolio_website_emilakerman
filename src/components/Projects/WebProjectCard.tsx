'use client';

import styled from 'styled-components';
import { theme } from '@/lib/theme';
import BrowserMockup from '@/components/BrowserMockup/BrowserMockup';
import type { WebProject } from '@/data/projects';

const Card = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: ${theme.spacing.lg};
  padding: ${theme.spacing.xl};
  border-radius: ${theme.radius.xl};
  background: ${theme.colors.bgCard};
  border: 1px solid ${theme.colors.border};
  transition: all 0.3s ease;

  &:hover {
    border-color: ${theme.colors.borderLight};
    background: ${theme.colors.bgLight};
  }
`;

const Header = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${theme.spacing.sm};
`;

const AppName = styled.h3`
  font-size: ${theme.fontSize.h3};
  font-weight: 700;
  color: ${theme.colors.text};
`;

const AppLink = styled.a`
  color: inherit;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

const Role = styled.span<{ $color: string }>`
  font-size: ${theme.fontSize.xs};
  color: ${({ $color }) => $color};
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
`;

const AppDescription = styled.p`
  font-size: ${theme.fontSize.small};
  color: ${theme.colors.textMuted};
  line-height: 1.6;
`;

const StackList = styled.ul`
  display: flex;
  /* Keeps the tags on the bottom edge when a card has less text. */
  margin-top: auto;
  flex-wrap: wrap;
  gap: ${theme.spacing.sm};
  list-style: none;
`;

const StackTag = styled.li`
  font-size: ${theme.fontSize.xs};
  color: ${theme.colors.text};
  padding: ${theme.spacing.xs} ${theme.spacing.md};
  border-radius: ${theme.radius.full};
  border: 1px solid ${theme.colors.borderLight};
  background: ${theme.colors.bg};
`;

interface WebProjectCardProps {
  project: WebProject;
  index: number;
}

export default function WebProjectCard({ project, index }: WebProjectCardProps) {
  return (
    <Card data-nosnippet={project.hideFromSearch ? "" : undefined}>
      <BrowserMockup
        accentColor={project.accentColor}
        name={project.name}
        index={index}
        url={project.url}
        screenshotUrl={project.screenshotUrl}
        layers={project.explodeLayers ? project.stack : undefined}
      />
      <Header>
        <AppName>
          {project.url ? (
            <AppLink href={project.url} target="_blank" rel="noopener noreferrer">
              {project.name}
            </AppLink>
          ) : (
            project.name
          )}
        </AppName>
        {project.role && (
          <Role $color={project.accentColor}>{project.role}</Role>
        )}
      </Header>
      <AppDescription>{project.description}</AppDescription>
      <StackList>
        {project.stack.map((tech) => (
          <StackTag key={tech}>{tech}</StackTag>
        ))}
      </StackList>
    </Card>
  );
}
