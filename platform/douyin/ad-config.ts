import type { AdConfig } from '../../src/platform/douyin';

// Internal QA build. Configure a real ad only with the authorized placement ID.
export const adConfig: AdConfig = { mode: 'mock' };

// Enable after registering catguard_event and its four fields in the platform console.
export const enablePlatformAnalytics = false;
