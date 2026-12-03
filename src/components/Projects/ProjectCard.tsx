'use client';

import styled from 'styled-components';
import { theme } from '@/lib/theme';
import PhoneMockup from '@/components/PhoneMockup/PhoneMockup';
import type { MobileProject } from '@/data/projects';

const Card = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  align-items: center;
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

const AppName = styled.h3`
  font-size: ${theme.fontSize.h3};
  font-weight: 700;
  color: ${theme.colors.text};
`;

const AppDescription = styled.p`
  font-size: ${theme.fontSize.small};
  color: ${theme.colors.textMuted};
  text-align: center;
  line-height: 1.6;
`;

const PlatformBadge = styled.span<{ $color: string }>`
  font-size: ${theme.fontSize.xs};
  color: ${({ $color }) => $color};
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
`;

const RolePill = styled.span`
  font-size: ${theme.fontSize.xs};
  font-weight: 600;
  color: ${theme.colors.text};
  padding: ${theme.spacing.xs} ${theme.spacing.md};
  border-radius: ${theme.radius.full};
  border: 1px solid ${theme.colors.borderLight};
  background: ${theme.colors.bg};
`;

interface ProjectCardProps {
  project: MobileProject;
  index: number;
}

export default function ProjectCard({ project, index }: ProjectCardProps) {
  return (
    <Card>
      <PhoneMockup
        platform={project.platform}
        accentColor={project.accentColor}
        name={project.name}
        index={index}
        screenshotUrl={project.screenshotUrl}
      />
      <PlatformBadge $color={project.accentColor}>{project.framework}</PlatformBadge>
      <AppName>{project.name}</AppName>
      {project.role && <RolePill>{project.role}</RolePill>}
      <AppDescription>{project.description}</AppDescription>
    </Card>
  );
}
