export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiErrorPayload {
  success: false;
  message: string;
  code: string;
  details?: Record<string, string[]>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt?: string;
}

export interface MgidAccount {
  id: string;
  userId: string;
  clientId: number;
  connectionStatus: 'connected' | 'disconnected' | 'error' | 'unknown';
  lastConnectionCheck: string | null;
  lastConnectionError: string | null;
  createdAt: string;
  updatedAt: string;
}

export type CampaignType = 'product' | 'push' | 'content' | 'search_feed';
export type BiddingStrategy = 'manualBidding' | 'targetCpa' | 'maxConversions';
export type LimitType = 'unlimited' | 'budget' | 'clicks';

export interface Money {
  amount: string;
  currency: string;
}

export interface CampaignItem {
  id: number;
  name?: string | null;
  showName?: string | null;
  type?: CampaignType | null;
  isAutoLaunchAdsAfterApproval?: boolean | null;
  bidding?: {
    strategy?: BiddingStrategy;
    price: number;
  } | null;
  status?: {
    id: number;
    name: 'active' | 'paused' | 'ended' | 'deleted' | string;
    reason?: string | null;
  } | null;
  schedule?: {
    startDate?: string | null;
    endDate?: string | null;
    dayparting?: Array<{ day: string; ranges: Array<{ startHour: number; endHour: number }> }>;
  } | null;
  limits?: {
    limitType: LimitType;
    dailyLimit?: number | null;
    overallLimit?: number | null;
    splitDailyLimitEvenly?: boolean | null;
  } | null;
  trackingLink?: string | null;
  sourcesOptimization?: boolean | null;
  createdAt?: string | null;
}

export interface TeaserItem {
  id: number;
  campaignId?: number | null;
  title?: string | null;
  advertText?: string | null;
  url?: string | null;
  imageLink?: string | null;
  priceOfClick?: number | null;
  callToAction?: string | null;
  adType?: string | null;
  category?: { id: number; name?: string | null; iabCode?: string | null } | null;
  status?: { code: string; reasonIfDropKarantin?: string[] | null } | null;
  statistics?: {
    clicks: number;
    hits: number;
    spent: number;
    ctr: string;
  } | null;
}

export interface MediaAsset {
  id: number;
  link: string;
  type: 'static-image' | 'video' | 'animation';
}

export interface TargetItem {
  id: number;
  name: string;
  description: string | null;
  type: 'url' | 'event' | 'postback';
  eventName: string | null;
  categoryId: number | null;
  urlCondition?: { type: 'starts' | 'contain' | 'ends'; value: string } | null;
}

export interface DictionaryItem {
  id: number;
  name: string;
  iso?: string;
  code?: string;
  deviceType?: string;
  version?: string | null;
  hasModeration?: boolean;
}
