import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useSoundFx } from '../../hooks/useSoundFx';
import { Button } from './Button';
import { Tabs, TabsList, TabsTrigger } from './Tabs';
import { Tooltip } from './Tooltip';
import type { ThemeMode } from '@shared/types';

/**
 * Shared top-right utility controls built with Radix Tooltip + Tabs + Button.
 */
export function TopControls() {
  const theme = useSettingsStore((s) => s.theme);
  const muted = useSettingsStore((s) => s.muted);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const toggleMute = useSettingsStore((s) => s.toggleMute);
  const { playPop } = useSoundFx();

  const handleToggleMute = () => {
    toggleMute();
    if (muted) {
      setTimeout(() => playPop(), 10);
    }
  };

  return (
    <div className="flex items-center gap-gutter-sm">
      <Tooltip content={muted ? 'Unmute sounds' : 'Mute sounds'}>
        <Button
          variant="icon"
          onClick={handleToggleMute}
          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </Button>
      </Tooltip>

      <Tabs
        value={theme}
        onValueChange={(value) => {
          setTheme(value as ThemeMode);
          playPop();
        }}
        aria-label="Theme mode"
      >
        <TabsList>
          <TabsTrigger value="light">
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Light</span>
          </TabsTrigger>
          <TabsTrigger
            value="dark"
            className="data-[state=active]:bg-electric-violet data-[state=active]:text-white"
          >
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dark</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}
