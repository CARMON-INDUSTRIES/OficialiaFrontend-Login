export function positionTour(target, panel, viewport) {
  const margin = 12;
  const gap = 18;
  const width = Math.min(360, viewport.width - margin * 2);
  const height = panel.height;
  const left = target
    ? Math.max(margin, Math.min(target.left + target.width / 2 - width / 2, viewport.width - width - margin))
    : Math.max(margin, viewport.width - width - margin);
  const below = target && target.bottom + gap + height <= viewport.height - margin;
  const proposedTop = !target ? viewport.height - height - margin
    : below ? target.bottom + gap : target.top - gap - height;
  const top = Math.max(margin, Math.min(proposedTop, viewport.height - height - margin));
  const arrow = target && (below || top + height <= target.top - 8)
    ? { side: below ? "top" : "bottom", left: Math.max(18, Math.min(width - 18, target.left + target.width / 2 - left)) }
    : null;
  return { top, left, width, arrow };
}
