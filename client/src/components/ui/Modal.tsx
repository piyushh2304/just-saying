import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../lib/utils';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
}

/**
 * Accessible dialog built on Radix UI Dialog (focus trap, portal, Escape, ARIA)
 * with Framer Motion spring entry and neo-brutalist comic styling.
 */
export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 z-50 bg-dark-ink/55"
              />
            </Dialog.Overlay>

            <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md pointer-events-none">
              <Dialog.Content asChild>
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className={cn(
                    'ink-card-lg pointer-events-auto w-full bg-surface-card text-deep-ink rounded-xl p-gutter-lg flex flex-col gap-gutter-md focus:outline-none',
                    maxWidthClass
                  )}
                >
                  <div className="flex items-start justify-between gap-gutter-md">
                    <div className="flex flex-col gap-1">
                      <Dialog.Title className="font-headline text-headline-md text-deep-ink">
                        {title}
                      </Dialog.Title>
                      {description && (
                        <Dialog.Description className="font-body text-body-md text-ink-muted">
                          {description}
                        </Dialog.Description>
                      )}
                    </div>
                    <Dialog.Close asChild>
                      <Button variant="icon" aria-label="Close modal">
                        <X className="w-5 h-5" />
                      </Button>
                    </Dialog.Close>
                  </div>
                  {children}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
