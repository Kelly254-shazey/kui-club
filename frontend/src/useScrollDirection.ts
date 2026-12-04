import { useEffect, useState } from 'react';

export function useScrollDirection(enabled = true) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setHidden(false);
      return;
    }

    let previousY = window.scrollY;
    let latestY = previousY;
    let previousDirection = 0;
    let accumulatedDistance = 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      const currentY = latestY;
      const distance = currentY - previousY;
      previousY = currentY;

      if (currentY <= 80) {
        previousDirection = 0;
        accumulatedDistance = 0;
        setHidden(false);
        return;
      }

      const direction = Math.sign(distance);
      if (direction === 0) return;
      if (direction !== previousDirection) {
        previousDirection = direction;
        accumulatedDistance = 0;
      }

      accumulatedDistance += Math.abs(distance);
      if (accumulatedDistance >= 8) {
        setHidden(direction > 0);
        accumulatedDistance = 0;
      }
    };

    const onScroll = () => {
      latestY = window.scrollY;
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [enabled]);

  return hidden;
}
