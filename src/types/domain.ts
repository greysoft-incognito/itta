// Itta domain types. Vocabulary is enforced — never substitute synonyms.
// See concept/ITTA_System_Prompt.md.

export type UserRole = 'sewee' | 'fashioner';

export type Gender = 'female' | 'male' | 'other';

/** Fashion ID: ITT-{TYPE}-{4 DIGITS}. e.g. ITT-D-4829, ITT-F-2281. */
export type FashionIdType = 'D' | 'F' | 'C' | 'P' | 'U'; // Design, Fabric, Catalog, Post, User/profile
export type FashionId = `ITT-${FashionIdType}-${string}`;

export interface UserProfile {
  id: string;
  fashionId: FashionId;
  name: string;
  email: string;
  avatarUrl?: string;
  location?: string;
  createdAt: string;
  /** Mocked here; server-owned later. Counts how many others follow this user. */
  followerCount?: number;
}

export interface Sewee extends UserProfile {
  role: 'sewee';
  gender?: Gender;
  plusSubscriber?: boolean;
}

export interface Fashioner extends UserProfile {
  role: 'fashioner';
  specialisms: string[];
  bio?: string;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  avgTurnaroundDays: number;
  startingPrice: number;
  proSubscriber: boolean;
  online?: boolean;
  /** On-time delivery reliability, 0–100. Docks effective rating when low. */
  reliabilityScore?: number;
  catalogs?: Catalog[];
}

export type CatalogVisibility = 'public' | 'premium';

export interface Catalog {
  id: string;
  fashionId: FashionId;
  fashionerId: string;
  name: string;
  visibility: CatalogVisibility;
  designCount: number;
  previewSwatches: string[]; // gradient css strings or image urls
  designs?: Design[];
}

/** Product variant — color, material, or other selectable attribute on a product page. */
export interface ProductVariant {
  id: string;
  label: string; // "Royal Blue", "Cotton", "Slim cut"
  swatch: string; // gradient or solid colour for the swatch dot
  imageUrl?: string; // optional image to swap into the carousel when selected
}

export interface Design {
  id: string;
  fashionId: FashionId;
  catalogId: string;
  fashionerId: string;
  fashionerName: string;
  title: string;
  price: number;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  swatch: string; // gradient or image
  imageUrl?: string; // explicit uploaded image — overrides the auto picsum image
  /** Multiple images for the product carousel (newer field; falls back to imageUrl). */
  images?: string[];
  /** Selectable variants — typically colour for designs. */
  variants?: ProductVariant[];
  isPremium?: boolean;
  bookmarked?: boolean;
}

export interface Fabric {
  id: string;
  fashionId: FashionId;
  name: string;
  category: 'ankara' | 'aso-oke' | 'lace' | 'guinea' | 'silk' | 'chiffon' | 'denim';
  pricePerUnit: number;
  unit: 'yard' | 'piece' | '5 yards';
  swatch: string;
  sellerName: string;
  sellerLocation?: string;
  bookmarked?: boolean;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  images?: string[];
  /** Colourway variants — same fabric in different palettes. */
  colorVariants?: ProductVariant[];
}

// ─── Marketplace product (unified: ready-made / fabric / accessory) ───────────

export type MarketKind = 'ready-made' | 'fabric' | 'accessory';

export interface MarketProduct {
  id: string;
  fashionId: FashionId;
  kind: MarketKind;
  category: string; // sub-category label, e.g. 'Agbada' | 'ankara' | 'Caps'
  name: string;
  price: number;
  unit?: string; // fabrics: 'yard' | 'piece' | '5 yards'
  sizes?: string[]; // ready-made
  swatch: string;
  imageUrl?: string;
  /** Multiple images for the product carousel (newer field; falls back to imageUrl). */
  images?: string[];
  /** Selectable colour/material variants. */
  variants?: ProductVariant[];
  sellerName: string;
  sellerLocation?: string;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
}

/** Customer review on a product (Design / Fabric / MarketProduct). */
export interface ProductReview {
  id: string;
  productId: string;
  userName: string;
  userInitials: string;
  rating: number; // 0–5
  body: string;
  createdAt: string;
}

// ─── Sew Request ─────────────────────────────────────────────────────────────

export type DesignReferenceKind = 'catalog' | 'fashion-id' | 'upload' | 'description';
export interface DesignReference {
  kind: DesignReferenceKind;
  designId?: string;
  fashionId?: FashionId;
  photos?: string[];
  description?: string;
}

export type FabricHandling = 'market-purchase' | 'own-fabric' | 'fashioner-sources';

export interface BudgetSpec {
  kind: 'fixed' | 'open';
  amount?: number;
}

export interface SewRequest {
  id: string;
  fashionId: FashionId;
  seweeId: string;
  fashionerId: string;
  designReference: DesignReference;
  measurementProfileId: string;
  fabricHandling: FabricHandling;
  budget: BudgetSpec;
  desiredDeliveryDate?: string; // ISO date
  notes?: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: string;
}

// ─── Sew Post (public, bid-on) ───────────────────────────────────────────────

export interface SewPost {
  id: string;
  fashionId: FashionId;
  seweeId: string;
  seweeName: string;
  body: string;
  tags: string[];
  budget: BudgetSpec;
  desiredDeliveryDays?: number;
  location?: string;
  createdAt: string;
  bidCount: number;
  /** Uploaded photos (data URLs in mock; remote URLs in prod). */
  images?: string[];
  /** Fashion IDs of public styles the poster tagged (Designs / Fabrics). Resolved to visuals. */
  taggedStyleIds?: FashionId[];
  /** Sewee-set preference gates for who can place a bid on this post. */
  bidGates?: BidGateSpec;
}

/** Sewee-defined eligibility gates. All optional — unset = no restriction. */
export interface BidGateSpec {
  minRating?: number; // 0–5
  minReliability?: number; // 0–100
  minCompletedJobs?: number;
  proOnly?: boolean;
  specialismMatchRequired?: boolean;
}

// ─── Order ───────────────────────────────────────────────────────────────────

export type MilestoneStage =
  | 'request-accepted'
  | 'fabric-received'
  | 'cutting-started'
  | 'sewing-in-progress'
  | 'delivered'
  | 'review-rating';

export interface Milestone {
  stage: MilestoneStage;
  label: string;
  reachedAt?: string;
  note?: string;
  photos?: string[];
}

export type OrderStatus = 'active' | 'completed' | 'disputed' | 'cancelled';

export interface Order {
  id: string;
  fashionId: FashionId;
  sewRequestId: string;
  seweeId: string;
  fashionerId: string;
  fashionerName: string;
  fashionerAvatarInitials: string;
  title: string;
  price: number;
  status: OrderStatus;
  currentStage: MilestoneStage;
  milestones: Milestone[];
  startedAt: string;
  etaDays?: number;
  /** Tailor's promised completion date (from the accepted bid). */
  promisedDate?: string;
  /** Snapshot of the bid's original promised date — captured at acceptance so
   *  later extensions can't erase the original target for reliability calc. */
  originalPromisedDate?: string;
  /**
   * Sewee-set absolute customer cutoff. Delivery after this counts as breach.
   * Replaces the auto-grace window (still computed as fallback when missing
   * from legacy mock orders).
   */
  hardStopDate?: string;
  /** Append-only audit trail of every extension request on this order. */
  extensions?: ExtensionRequest[];
  /** Actual delivery timestamp (mirrors the 'delivered' milestone reachedAt). */
  deliveredDate?: string;
}

export type ExtensionStatus = 'pending' | 'approved' | 'denied' | 'withdrawn';

export interface ExtensionRequest {
  id: string;
  orderId: string;
  /** Snapshot of the promised date at the moment of request. */
  fromPromisedDate: string;
  /** Fashioner's proposed new promised date. */
  toPromisedDate: string;
  /** Optional Fashioner-provided reason. */
  reason?: string;
  requestedAt: string;
  status: ExtensionStatus;
  respondedAt?: string;
  /** Optional Sewee note left when approving/denying. */
  sewerNote?: string;
  /**
   * Set when the Sewee approves *and* shifts the hard-stop too (because the
   * new promised date would otherwise push past the current hard-stop).
   */
  newHardStopDate?: string;
}

// ─── Measurement ─────────────────────────────────────────────────────────────

export type MeasurementZone = 'shoulder' | 'bust' | 'waist' | 'hip' | 'sleeve' | 'inseam';

export interface MeasurementProfile {
  id: string;
  seweeId: string;
  label: string; // "Current", "Formal Wear"
  isDefault: boolean;
  values: Partial<Record<MeasurementZone, number>>; // stored in cm
  unitPreference: 'cm' | 'in';
  updatedAt: string;
}

// ─── Bid (Fashioner offer on a Sew Post) ─────────────────────────────────────

export interface Bid {
  id: string;
  fashionId: FashionId;
  postId: string;
  fashionerId: string;
  fashionerName: string;
  fashionerRating: number;
  fashionerProSubscriber: boolean;
  fashionerAvatarSwatch: string; // gradient css
  amount: number;
  estimatedDays: number;
  message: string;
  portfolioSampleSwatches?: string[];
  createdAt: string;
  status: 'pending' | 'shortlisted' | 'accepted' | 'declined';
}

// ─── Review (Sewee → Fashioner after completed order) ────────────────────────

export interface Review {
  id: string;
  fashionerId: string;
  orderId: string;
  seweeName: string;
  seweeInitials: string;
  rating: number; // 0–5
  body: string;
  garmentTag?: string; // e.g. "Agbada"
  createdAt: string;
  fashionerReply?: string;
}

// ─── Portfolio item (image card in a Fashioner's portfolio) ──────────────────

export interface PortfolioItem {
  id: string;
  fashionerId: string;
  swatch: string; // gradient or image
  caption?: string;
  garmentTag?: string;
  postedAt: string;
}

// ─── Notification ────────────────────────────────────────────────────────────

export type NotificationKind = 'milestone' | 'bid' | 'request' | 'message' | 'system' | 'order';

export interface Notification {
  id: string;
  recipientRole: UserRole;
  kind: NotificationKind;
  title: string;
  body: string;
  href?: string;
  read: boolean;
  createdAt: string;
  iconTone?: 'gold' | 'teal' | 'coral' | 'navy';
}

// ─── Message (in-order chat thread) ──────────────────────────────────────────

export interface Message {
  id: string;
  threadId: string; // orderId
  fromRole: UserRole;
  body: string;
  photoUrls?: string[];
  createdAt: string;
  status?: 'sending' | 'delivered' | 'read';
}

// ─── ActivityEvent (Sewee dashboard feed) ────────────────────────────────────

export type ActivityKind =
  | 'bid-received'
  | 'milestone-reached'
  | 'order-accepted'
  | 'order-completed'
  | 'design-saved'
  | 'fashioner-followed'
  | 'post-new-bid'
  | 'review-published';

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  title: string;
  body?: string;
  href?: string;
  iconTone?: 'gold' | 'teal' | 'coral' | 'navy';
  createdAt: string;
}

// ─── Gamification ────────────────────────────────────────────────────────────
// Three orthogonal scores: XP/tier (reputation, value-only, losable for fashioners),
// coins (spendable engagement currency), streak (daily habit). Server-authoritative;
// the client displays + celebrates only. See GAMIFICATION_PLAN.md.

/** Sewee gem ladder (loyalty / buyer-trust). */
export type SeweeTierKey = 'silver' | 'gold' | 'diamond';
/** Fashioner craft ladder (maker reputation). */
export type FashionerTierKey = 'apprentice' | 'tailor' | 'master' | 'couturier' | 'atelier';
export type TierKey = SeweeTierKey | FashionerTierKey;

/** Maintenance gates a fashioner must *currently* meet to hold a tier (losable). */
export interface TierGates {
  reliability?: number;
  rating?: number;
  completedOrders?: number;
  paidOrders?: number;
}

export interface TierDef {
  key: TierKey;
  role: UserRole;
  order: number; // 0-based rank within the ladder
  label: string;
  xpFloor: number; // monotonic unlock — never lost
  gates?: TierGates; // current maintenance requirements (drives decay)
  tone: 'gold' | 'teal' | 'coral' | 'navy' | 'plum'; // badge colour token
}

/** Events the rules engine consumes. Value events grant XP; engagement events grant coins only. */
export type GamificationEventType =
  | 'app-open'
  | 'design-saved'
  | 'marketplace-viewed'
  | 'fashioner-viewed'
  | 'fashioner-followed'
  | 'measurement-updated'
  | 'measurement-profile-completed'
  | 'profile-completed'
  | 'order-placed'
  | 'order-completed'
  | 'review-left'
  | 'five-star-received'
  | 'request-responded'
  | 'milestone-updated'
  | 'bid-placed'
  | 'review-replied'
  | 'portfolio-published'
  | 'catalog-created'
  | 'referral-signup'
  | 'referral-converted';

export interface GamificationEvent {
  type: GamificationEventType;
  /** Idempotency key — the same key is never applied twice. */
  key?: string;
  meta?: Record<string, string | number | boolean>;
  at?: string; // ISO; defaults to now
}

export interface CoinLedgerEntry {
  id: string;
  delta: number; // + earn, − spend
  reason: string; // e.g. 'daily-open', 'quest:save-design', 'sink:boost-post'
  balanceAfter: number;
  createdAt: string;
  capped?: boolean; // counted against the daily earn cap (grindable sources)
}

export interface XpEvent {
  id: string;
  amount: number;
  reason: string;
  createdAt: string;
}

export type QuestCadence = 'daily' | 'weekly' | 'milestone' | 'seasonal';

export interface QuestDef {
  id: string;
  role: UserRole | 'both';
  cadence: QuestCadence;
  title: string;
  description?: string;
  event: GamificationEventType; // event that advances this quest
  target: number; // occurrences needed to complete
  coinReward: number;
  xpReward?: number; // usually 0 for daily/browse; >0 for value milestones
  activeFrom?: string; // seasonal window (ISO)
  activeTo?: string;
}

export interface QuestProgress {
  questId: string;
  count: number;
  completed: boolean;
  claimed: boolean;
  /** Reset bucket: 'YYYY-MM-DD' (daily), 'YYYY-Www' (weekly), 'once' (milestone). */
  period: string;
  updatedAt: string;
}

export interface GamificationStreak {
  current: number;
  longest: number;
  lastOpenDate: string; // 'YYYY-MM-DD'
  freezes: number; // available streak freezes
}

/** Progression inputs the tier math reads. Server owns these; mirrored here for the mock. */
export interface GamificationStats {
  completedOrders: number;
  paidOrders: number;
  reviewsLeft: number;
  fiveStarReviews: number;
  referralsConverted: number;
  reliability: number; // mirrors Fashioner.reliabilityScore
  rating: number; // mirrors Fashioner.rating
}

export interface GamificationProfile {
  userId: string;
  role: UserRole;
  coins: number; // current balance (ledger sum)
  xp: number; // monotonic
  tierKey: TierKey;
  streak: GamificationStreak;
  stats: GamificationStats;
  questProgress: QuestProgress[];
  claimable: string[]; // questIds completed and awaiting claim
  coinLedger: CoinLedgerEntry[];
  xpEvents: XpEvent[];
  processedEvents: string[]; // idempotency keys already applied
  /** Moments engine — pending prompts (tier-ups, streak saves, reward nudges). */
  prompts: MomentPrompt[];
  /** Suppression list — prompts dismissed; same id won't re-fire for ~24h. */
  dismissedPromptIds: string[];
  /** Coin-store ownership (Track D, Phase 5). */
  inventory: GamificationInventory;
  updatedAt: string;
}

// ─── Moments engine (Phase 3, Track B) ───────────────────────────────────────

export type MomentKind =
  | 'tier-up'
  | 'streak-save'
  | 'reward-ready'
  | 'invite-prompt';

export interface MomentPrompt {
  id: string;
  kind: MomentKind;
  /** Higher = surfaced first. tier-up 100, streak-save 80, invite 50, reward-ready 30. */
  priority: number;
  title: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  meta?: Record<string, string | number | boolean>;
  createdAt: string;
}

// ─── Coin-store inventory (Phase 5, Track D) ─────────────────────────────────

export interface GamificationInventory {
  /** Ids of every cosmetic the user has bought (history). */
  ownedCosmetics: string[];
  /** Currently equipped profile-frame cosmetic id. */
  activeFrame?: string;
  /** Currently equipped tier flair cosmetic id. */
  activeFlair?: string;
  /** Active boosts (post / listing) — server-owned in prod; mock stamp here. */
  activeBoosts: ActiveBoost[];
}

export interface ActiveBoost {
  id: string;
  kind: 'sew-post' | 'fashioner-listing';
  targetId: string;
  startedAt: string;
  expiresAt: string;
}

// ─── Referrals (Phase 4, Track C) ────────────────────────────────────────────

export type ReferralStatus = 'pending' | 'converted' | 'expired';

export interface ReferralRecord {
  id: string;
  referrerId: string;
  /** Referee identity — Fashion-ID share if not yet a user; user id once they sign up. */
  referreeId?: string;
  referreeName?: string;
  /** Code the referee used at signup (Fashion-ID short form). */
  code: string;
  status: ReferralStatus;
  signupAt?: string;
  convertedAt?: string;
  /** Total coins awarded to the referrer for this referral. */
  coinsAwarded: number;
  createdAt: string;
}
