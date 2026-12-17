import { useEffect, type RefObject } from 'react';

export function useKeyboard(root: RefObject<HTMLElement | null>) {
  // The document scrolls normally. Only the input dock needs to follow the
  // part of the layout viewport obscured by the iOS keyboard.
  useEffect(() => {
    const viewport = window.visualViewport;
    const station = root.current;
    if (!viewport || !station) return;
    let frame = 0;
    const resize = () => {
      const covered = Math.max(0, document.documentElement.clientHeight - viewport.height - viewport.offsetTop);
      station.style.setProperty('--keyboard', viewport.scale === 1 ? covered + 'px' : '0px');
      station.toggleAttribute('data-short', viewport.height < 480);
      cancelAnimationFrame(frame);
      if (viewport.scale !== 1 || !station.querySelector('input:focus')) return;
      // A sticky footer cannot travel above its parent on a very short screen.
      frame = requestAnimationFrame(() => {
        const dock = document.activeElement?.closest('.input-dock');
        if (!dock) return;
        const clipped = dock.getBoundingClientRect().bottom - viewport.offsetTop - viewport.height;
        if (clipped > 1) window.scrollBy(0, Math.ceil(clipped));
      });
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, [root]);

}
