import { type ComponentProps, type MouseEvent, useSyncExternalStore } from 'react';

const CHANGED = 'parkup:navigate';

function subscribe(onChange: () => void) {
  addEventListener('popstate', onChange);
  addEventListener(CHANGED, onChange);
  return () => {
    removeEventListener('popstate', onChange);
    removeEventListener(CHANGED, onChange);
  };
}

/** The current path, without the query. */
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname);

/** Opens a page of this application without reloading it. */
export function navigate(to: string) {
  history.pushState(null, '', to);
  dispatchEvent(new Event(CHANGED));
  // As after a normal page load, so that nobody starts in the middle of the new page.
  scrollTo(0, 0);
}

/** Links from before pages had addresses of their own, such as `#/facilities/1`. */
export function replaceOldAddress() {
  if (!location.hash.startsWith('#/')) return;
  const path = location.hash.slice(1).replace(/^\/facilities\//, '/parking/');
  history.replaceState(null, '', path);
}

type LinkProps = Omit<ComponentProps<'a'>, 'href'> & { to: string };

/** A normal link that can also be opened in a new tab, copied or used with a keyboard. */
export function Link({ to, onClick, ...props }: LinkProps) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    const isPlainClick =
      event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (event.defaultPrevented || !isPlainClick) return;
    event.preventDefault();
    navigate(to);
  }
  return <a href={to} onClick={follow} {...props} />;
}
