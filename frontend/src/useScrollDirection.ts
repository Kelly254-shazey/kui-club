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
    let accumulatedDistance = 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      const currentY = latestY;
      const distance = currentY - previousY;
      previousY = currentY;

      if (currentY <= 80) {
        accumulatedDistance = 0;
        setHidden(false);
        return;
      }

      if (distance === 0) return;
      if (Math.sign(distance) !== Math.sign(accumulatedDistance)) {
        accumulatedDistance = 0;
      }
      accumulatedDistance += distance;

      if (accumulatedDistance >= 8) {
        setHidden(true);
        accumulatedDistance = 0;
      } else if (accumulatedDistance <= -8) {
        setHidden(false);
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
