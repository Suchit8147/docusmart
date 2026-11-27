import { ADS_CONFIG, shouldRenderAdSlot, type AdPlacementId } from '../../config/ads';

interface AdSlotProps {
  placement: AdPlacementId;
  className?: string;
}

/**
 * Non-intrusive, responsive advertisement container.
 * Renders nothing until Google AdSense is approved and explicitly enabled.
 * Never placed adjacent to upload, process, or download buttons.
 */
export function AdSlot({ placement, className = '' }: AdSlotProps) {
  if (!shouldRenderAdSlot(placement, ADS_CONFIG)) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      data-ad-placement={placement}
      className={`rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-center text-xs text-slate-500 ${className}`}
    >
      Advertisement
    </aside>
  );
}
