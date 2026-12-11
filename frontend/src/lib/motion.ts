import type { Transition } from 'motion/react';

export const spring = {
  control: { type: 'spring', stiffness: 540, damping: 32, mass: 0.65 },
  panel: { type: 'spring', stiffness: 420, damping: 36 },
} as const satisfies Record<string, Transition>;

export const pressable = {
  whileHover: { y: -1 },
  whileTap: { scale: 0.97, y: 0 },
  transition: spring.control,
};
