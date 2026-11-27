export type AdPlacementId =
  | 'homepage-mid'
  | 'tools-directory-banner'
  | 'tool-content-below';

export interface AdConfig {
  enabled: boolean;
  adsenseClientId: string;
  placements: Record<AdPlacementId, boolean>;
}

const adsenseClientId = import.meta.env.VITE_ADSENSE_CLIENT_ID?.trim() ?? '';

/**
 * Central Google AdSense placement configuration.
 * Remains disabled until AdSense is approved and `VITE_ADSENSE_CLIENT_ID` + `enabled: true` are set.
 * Placements are strictly in content areas — never adjacent to upload, process, or download buttons.
 */
export const ADS_CONFIG: AdConfig = {
  enabled: false,
  adsenseClientId,
  placements: {
    'homepage-mid': true,
    'tools-directory-banner': true,
    'tool-content-below': true,
  },
};

export function shouldRenderAdSlot(
  placement: AdPlacementId,
  config: AdConfig = ADS_CONFIG
): boolean {
  if (!config.enabled || !config.adsenseClientId) return false;
  return Boolean(config.placements[placement]);
}
