import { useState, useEffect, useLayoutEffect, useRef } from 'react';

// One tooltip card for the whole site. Add data-tip="Name" data-tip-text="What it does" to any element.
export default function Tooltip() {
  const [tip, setTip] = useState(null);
  const [pos, setPos] = useState(null);
  const card = useRef(null);

  useEffect(() => {
    let target = null;
    let timer;
    let observer;
    const hide = () => {
      target = null;
      clearTimeout(timer);
      observer?.disconnect();
      setTip(null);
      setPos(null);
    };
    const read = () => {
      if (!target.isConnected) return hide();
      setTip({ el: target, name: target.dataset.tip, text: target.dataset.tipText });
    };
    const show = (el) => {
      if (el === target) return;
      hide();
      if (!el) return;
      target = el;
      timer = setTimeout(() => {
        read();
        // follow label changes (Play -> Pause) and disappear with the button
        observer = new MutationObserver(() => target && read());
        observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-tip', 'data-tip-text'] });
      }, 300);
    };
    const over = (e) => e.pointerType !== 'touch' && show(e.target.closest?.('[data-tip]'));
    const focus = (e) => e.target.matches?.('[data-tip]:focus-visible') && show(e.target);
    document.addEventListener('pointerover', over);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', hide);
    window.addEventListener('scroll', hide, true);
    return () => {
      hide();
      document.removeEventListener('pointerover', over);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', hide);
      window.removeEventListener('scroll', hide, true);
    };
  }, []);

  // Sits under the button, or above it near the bottom of the screen, and stays on screen.
  useLayoutEffect(() => {
    if (!tip) return;
    const r = tip.el.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = card.current;
    const below = r.bottom + 8 + h < window.innerHeight - 8;
    setPos({
      left: Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)),
      top: below ? r.bottom + 8 : r.top - h - 8,
    });
  }, [tip]);

  if (!tip) return null;
  return (
    <div
      ref={card}
      role="tooltip"
      className="pointer-events-none fixed z-[100] w-max max-w-[220px] rounded-xl bg-[#1C1C1E] px-3 py-2 shadow-xl shadow-black/60 transition-opacity duration-150"
      style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, opacity: pos ? 1 : 0 }}
    >
      <p className="text-xs font-medium text-[#F5F5F7]">{tip.name}</p>
      {tip.text && <p className="mt-0.5 text-[11px] leading-4 text-[#8E8E93]">{tip.text}</p>}
    </div>
  );
}
