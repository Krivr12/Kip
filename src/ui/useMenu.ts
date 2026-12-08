import { useEffect, useRef, type KeyboardEvent } from "react";

/**
 * Keyboard behaviour for a small popup menu (role="menu"): focus moves into it on open, arrow keys, Home and End
 * move between items, Escape closes it, and focus returns to the trigger when it closes.
 * Attach `triggerRef` to the opening button, `menuRef` to the menu, and `onKeyDown` to a wrapper around both.
 */
export function useMenu(open: boolean, onClose: () => void) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const items = menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]');
    const checked = menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    (checked ?? items?.[0])?.focus();
    const trigger = triggerRef.current;
    return () => trigger?.focus();
  }, [open]);

  function onKeyDown(e: KeyboardEvent) {
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])];
    if (items.length === 0) return;
    const at = items.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (e.key === "ArrowDown") next = (at + 1) % items.length;
    else if (e.key === "ArrowUp") next = (at - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    else if (e.key === "Tab") onClose();
    if (next >= 0) {
      e.preventDefault();
      items[next].focus();
    }
  }

  return { triggerRef, menuRef, onKeyDown };
}
