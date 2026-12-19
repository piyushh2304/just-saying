import type { AvatarConfig } from '@shared/types';
import { getAvatarBackdropClass } from '../../data/mockLobby';
import { cn } from '../../lib/utils';

interface DoodleAvatarProps {
  avatar: AvatarConfig;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const containerSizes = {
  xs: 'w-8 h-8 rounded-sm border-2',
  sm: 'w-11 h-11 rounded border-2',
  md: 'w-16 h-16 rounded-lg ink-avatar',
  lg: 'w-20 h-20 rounded-xl ink-avatar',
  xl: 'w-28 h-28 rounded-xl ink-avatar',
};

const svgSizes = {
  xs: 'w-7 h-7',
  sm: 'w-9 h-9',
  md: 'w-14 h-14',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

/**
 * Reusable hand-drawn comic doodle avatar rendered as crisp SVG.
 * Used on Home, Lobby, Active Game Leaderboard, Prompt Picker, and Podium.
 */
export function DoodleAvatar({ avatar, size = 'md', className }: DoodleAvatarProps) {
  const { color, shape, eyes, mouth, accessory } = avatar;
  const backdrop = getAvatarBackdropClass(color);

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center border-dark-ink shrink-0 overflow-hidden',
        backdrop,
        containerSizes[size],
        className
      )}
    >
      <svg viewBox="0 0 64 64" className={svgSizes[size]} fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Head Shape */}
        {shape === 'square' && (
          <rect x="13" y="18" width="38" height="34" rx="13" fill={color} stroke="#1A1A2E" strokeWidth="3" />
        )}
        {shape === 'circle' && (
          <circle cx="32" cy="35" r="18" fill={color} stroke="#1A1A2E" strokeWidth="3" />
        )}
        {shape === 'blob' && (
          <path
            d="M15 35C14 22 23 16 33 17C44 18 50 25 49 36C48 47 41 53 31 52C21 51 16 46 15 35Z"
            fill={color}
            stroke="#1A1A2E"
            strokeWidth="3"
          />
        )}

        {/* Accessory (drawn behind glasses/eyes if crown/cap) */}
        {accessory === 'crown' && (
          <path
            d="M20 19L24 10L32 15.5L40 10L44 19Z"
            fill="#FFAE00"
            stroke="#1A1A2E"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
        {accessory === 'cap' && (
          <g>
            <path
              d="M16 23C16 14 48 14 48 23Z"
              fill="#603CE2"
              stroke="#1A1A2E"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M45 23H54" stroke="#1A1A2E" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
        {accessory === 'sweat' && (
          <path
            d="M50 18C53.5 22.5 53.5 27 50 27C46.5 27 46.5 22.5 50 18Z"
            fill="#38BDF8"
            stroke="#1A1A2E"
            strokeWidth="2"
          />
        )}

        {/* Eyes */}
        {eyes === 'glasses' && (
          <g>
            <rect x="18" y="27" width="12" height="9" rx="3" fill="#FFFFFF" stroke="#1A1A2E" strokeWidth="2.5" />
            <rect x="34" y="27" width="12" height="9" rx="3" fill="#FFFFFF" stroke="#1A1A2E" strokeWidth="2.5" />
            <line x1="30" y1="31" x2="34" y2="31" stroke="#1A1A2E" strokeWidth="2.5" />
            <circle cx="24" cy="31.5" r="2.2" fill="#1A1A2E" />
            <circle cx="40" cy="31.5" r="2.2" fill="#1A1A2E" />
          </g>
        )}
        {eyes === 'dots' && (
          <g>
            <circle cx="25" cy="32" r="2.9" fill="#1A1A2E" />
            <circle cx="39" cy="32" r="2.9" fill="#1A1A2E" />
          </g>
        )}
        {eyes === 'wide' && (
          <g>
            <circle cx="25" cy="31.5" r="4.8" fill="#FFFFFF" stroke="#1A1A2E" strokeWidth="2.5" />
            <circle cx="39" cy="31.5" r="4.8" fill="#FFFFFF" stroke="#1A1A2E" strokeWidth="2.5" />
            <circle cx="26" cy="31.5" r="2" fill="#1A1A2E" />
            <circle cx="40" cy="31.5" r="2" fill="#1A1A2E" />
          </g>
        )}

        {/* Mouth */}
        {mouth === 'smile' && (
          <path d="M25 42Q32 47.5 39 42" stroke="#1A1A2E" strokeWidth="3" strokeLinecap="round" />
        )}
        {mouth === 'smirk' && (
          <path d="M26 43Q34 45 40 40.5" stroke="#1A1A2E" strokeWidth="3" strokeLinecap="round" />
        )}
        {mouth === 'shock' && (
          <ellipse cx="32" cy="43" rx="4.8" ry="3.6" fill="#FFFFFF" stroke="#1A1A2E" strokeWidth="2.5" />
        )}
      </svg>
    </div>
  );
}
