import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Flame } from 'lucide-react';
import { DrawingBoard, Toolbar } from './components/canvas';
import { ActiveGameScreen } from './components/game';
import { HomeScreen, LobbyScreen } from './components/lobby';
import { Badge, Button, TopControls } from './components/ui';
import { useCanvasStore } from './store/useCanvasStore';
import { useGameStore } from './store/useGameStore';

/**
 * Temporary standalone Sketchpad view so you can jump back to test Step 2 anytime
 * before Step 4 embeds the canvas inside the Active Game Screen.
 */
function CanvasPreview() {
  const strokeCount = useCanvasStore((s) => s.strokes.length);
  const undo = useCanvasStore((s) => s.undo);
  const setTool = useCanvasStore((s) => s.setTool);
  const backToHome = useGameStore((s) => s.backToHome);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        undo();
      } else if (key === 'p') {
        setTool('pen');
      } else if (key === 'e') {
        setTool('eraser');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, setTool]);

  return (
    <div className="min-h-screen flex flex-col p-gutter-md sm:p-gutter-lg max-w-6xl mx-auto gap-gutter-md">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <Button variant="surface" size="sm" onClick={backToHome}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </Button>
          <span className="ink-pill w-9 h-9 rounded-lg bg-flame-amber text-dark-ink flex items-center justify-center -rotate-6">
            <Flame className="w-4 h-4 fill-current" aria-hidden="true" />
          </span>
          <h1 className="font-headline text-headline-md text-deep-ink">Sketchpad</h1>
          <Badge tone="soft-amber" mono>
            {strokeCount} {strokeCount === 1 ? 'stroke' : 'strokes'}
          </Badge>
        </div>
        <TopControls />
      </header>

      <main className="flex-1 flex flex-col gap-gutter-md min-h-[460px]">
        <DrawingBoard className="flex-1 min-h-[420px] sm:min-h-[520px]" />
        <Toolbar />
      </main>
    </div>
  );
}

/**
 * Root view switcher for Just Saying!.
 * Restores active room/game session on reload so refreshing keeps you in your game.
 */
export default function App() {
  const view = useGameStore((s) => s.view);
  const restoreSession = useGameStore((s) => s.restoreSession);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={view}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
      >
        {view === 'home' && <HomeScreen />}
        {view === 'lobby' && <LobbyScreen />}
        {view === 'game' && <ActiveGameScreen />}
        {view === 'canvas-preview' && <CanvasPreview />}
      </motion.div>
    </AnimatePresence>
  );
}
