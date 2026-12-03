'use client';

import styled from 'styled-components';
import { theme } from '@/lib/theme';
import { setLookChoice, useLook, useLookChoice, type LookChoice } from '@/lib/look';

const OPTIONS: { value: LookChoice; label: string }[] = [
  { value: 'random', label: 'Random' },
  { value: 'aurora', label: 'Normal' },
  { value: 'dystopia', label: 'Dystopian' },
];

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${theme.spacing.sm};
`;

const Group = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid ${theme.colors.border};
  border-radius: ${theme.radius.full};
  background: ${theme.colors.bgCard};
`;

const Legend = styled.span`
  padding: 0 ${theme.spacing.sm} 0 ${theme.spacing.md};
  font-size: ${theme.fontSize.xs};
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: ${theme.colors.textDim};
`;

const Option = styled.button<{ $on: boolean }>`
  padding: 6px 14px;
  border: none;
  border-radius: ${theme.radius.full};
  background: ${({ $on }) => ($on ? theme.colors.accent : 'transparent')};
  color: ${({ $on }) => ($on ? theme.colors.onAccent : theme.colors.textMuted)};
  font: inherit;
  font-size: ${theme.fontSize.small};
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease;

  &:hover {
    color: ${({ $on }) => ($on ? theme.colors.onAccent : theme.colors.text)};
  }

  &:focus-visible {
    outline: 2px solid ${theme.colors.accentLight};
    outline-offset: 2px;
  }
`;

const Note = styled.p`
  min-height: 1.4em;
  font-size: ${theme.fontSize.xs};
  color: ${theme.colors.textDim};
`;

/**
 * Lets the visitor choose how the site looks. The choice is saved in the
 * browser; "Random" flips a coin on every visit.
 */
export default function LookToggle() {
  const choice = useLookChoice();
  const look = useLook();

  return (
    <Wrapper>
      <Group role="radiogroup" aria-label="Site look">
        <Legend aria-hidden>Look</Legend>
        {OPTIONS.map(({ value, label }) => (
          <Option
            key={value}
            type="button"
            role="radio"
            aria-checked={choice === value}
            $on={choice === value}
            onClick={() => setLookChoice(value)}
          >
            {label}
          </Option>
        ))}
      </Group>
      <Note>
        {choice === 'random' &&
          look &&
          `A coin flip on every visit. This time: ${look === 'dystopia' ? 'dystopian' : 'normal'}.`}
      </Note>
    </Wrapper>
  );
}
