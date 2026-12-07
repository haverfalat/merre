import { useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';
import type { PresenceProps } from './Presence.types';

/** Keep React in charge of removal; never reparent nodes to animate an exit. */
export function Presence({ visible, preset = 'fade', entering, exiting, children, ...props }: PresenceProps) {
  void entering;
  void exiting;
  const root = useRef<ComponentRef<typeof View>>(null);
  const [content, setContent] = useState(children);
  const [present, setPresent] = useState(visible);
  if (visible && children !== content) setContent(() => children);
  if (visible && !present) setPresent(true);
  useLayoutEffect(() => {
    if (!present) return;
    const element = root.current as unknown as HTMLElement | null;
    if (!element?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let canceled = false;
      if (!visible) queueMicrotask(() => { if (!canceled) setPresent(false); });
      return () => { canceled = true; };
    }
    const distance =
      preset === 'sheet'
        ? element.getBoundingClientRect().height + 24
        : preset === 'dropdown'
          ? -8
          : preset === 'popup'
            ? 8
            : preset === 'content'
              ? 6
              : 0;
    const hiddenTransform =
      preset === 'sidebar'
        ? 'translateX(-22px)'
        : preset === 'popup'
          ? `translateY(${distance}px) scale(0.975)`
          : preset === 'dropdown'
            ? `translateY(${distance}px) scale(0.99)`
            : `translateY(${distance}px)`;
    const shownTransform =
      preset === 'sidebar'
        ? 'translateX(0)'
        : preset === 'popup' || preset === 'dropdown'
          ? 'translateY(0) scale(1)'
          : 'translateY(0)';
    const hidden = { opacity: preset === 'sheet' ? 1 : 0, transform: hiddenTransform };
    const shown = { opacity: 1, transform: shownTransform };
    const animation = element.animate(visible ? [hidden, shown] : [shown, hidden], {
      duration: visible
        ? preset === 'sidebar' || preset === 'sheet'
          ? 270
          : preset === 'content'
            ? 230
            : 210
        : 155,
      easing: visible ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'both',
    });
    let canceled = false;
    void animation.finished
      .then(() => {
        if (!canceled) {
          if (!visible) setPresent(false);
          else animation.cancel();
        }
      })
      .catch(() => {});
    return () => {
      canceled = true;
      animation.cancel();
    };
  }, [visible, present, preset]);
  return present ? (
    <View
      {...props}
      ref={root}
      pointerEvents={visible ? props.pointerEvents : 'none'}
      aria-hidden={!visible || props['aria-hidden']}
    >
      {visible ? children : content}
    </View>
  ) : null;
}
