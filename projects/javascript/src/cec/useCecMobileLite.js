import { useEffect, useState } from 'react';

/** Phone-sized touch devices get a lighter play screen (no per-frame ambient effects). */
const MOBILE_LITE_MQ = '(max-width: 900px) and (hover: none) and (pointer: coarse)';

function readMobileLite() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(MOBILE_LITE_MQ).matches;
}

/**
 * True on touch phones/small tablets, false on desktop.
 * Initial value is read synchronously so heavy effects never mount on mobile, even briefly.
 */
export function useCecMobileLite() {
  const [mobileLite, setMobileLite] = useState(readMobileLite);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(MOBILE_LITE_MQ);
    const update = () => setMobileLite(mq.matches);

    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return mobileLite;
}
