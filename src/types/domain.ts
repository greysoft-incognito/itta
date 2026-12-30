// Itta domain types. Vocabulary is enforced, never substitute synonyms.
// See concept/ITTA_System_Prompt.md.

// 'rider' and 'curator' are ADMIN-PROVISIONED: neither is self-signup, so
// both are excluded from the register/link-account role pickers.
export type UserRole = 'client' | 'tailor' | 'seller' | 'curator' | 'rider';

export type Gender = 'female' | 'male' | 'other';

/** Content preference: what the Client wants biased toward in feeds. */
export type ContentGenderPref = 'female' | 'male' | 'all';

/** Tag on a piece of content describing who it's typically for. */
export type TargetGender = 'female' | 'male' | 'unisex';

/**
 * Climate a design is made for. Drives the Winter / Summer sections of the
 * Diaspora market (`/diaspora`). `all-season` shows under both.
 * itta-api diaspora support, live since 2026-11-17.
 */
export type DesignSeason = 'winter' | 'summer' | 'all-season';

/**
 * Where a diaspora sew request should be delivered. Sent on
 * `POST /sew-requests` as `shipping` when the client orders from the Diaspora
 * market. The tailor quotes international shipping against it (prices stay in
 * NGN). itta-api diaspora support, live since 2026-11-17.
 */
export interface SewRequestShipping {
  international: true;
  /** Destination country name, e.g. "United Kingdom". */
  country: string;
}

// ─── KYC + multi-account ─────────────────────────────────────────────────────

export type KycTier = 0 | 1 | 2;
export type KycStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

/** A profile's paid plan as the API summarises it. */
export interface PlanSummary {
  code: string;
  name: string;
  rank: number;
  /** The plan shows a badge on the profile. */
  badge: boolean;
}

/** Person-level identity. Shared across every account the same person owns. */
export interface PersonIdentity {
  legalName?: string;
  dateOfBirth?: string; // ISO date
  nin?: string; // National Identification Number (Nigeria)
  ninStatus?: KycStatus;
  selfieUrl?: string;
  phone?: string;
  phoneVerifiedAt?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
}

/** A KYC verification step, driven by the provider (Arkyc). identity → Tier 1, address → Tier 2. */
export type KycVerificationStep = 'identity' | 'address';

/** Provider session lifecycle status. */
export type KycSessionStatus =
  | 'not_started'
  | 'in_progress'
  | 'in_review'
  | 'approved'
  | 'declined'
  | 'abandoned'
  | 'expired'
  | 'failed';

/** One provider verification session (the widget opens with `sessionToken`). */
export interface KycStepSession {
  id: string;
  step: KycVerificationStep;
  provider: string;
  status: KycSessionStatus;
  sessionId: string;
  /** Single-use client token (Arkyc v2): claimed by the first browser that opens it. */
  sessionToken: string | null;
  verificationUrl: string | null;
  canRetry: boolean;
  /** The capture is done and the provider is deciding; nothing left for the person to do. */
  processing?: boolean;
  reason?: string | null;
  submittedAt?: string | null;
  decidedAt?: string | null;
  createdAt: string;
}

/** KYC progress for a single account. Tier 2 needs Tier 1 first. */
export interface AccountKyc {
  tier: KycTier;
  status: KycStatus;
  submittedAt?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  /** Tier 2 fields, populated when upgrading past Basic. */
  bvn?: string; // Tailor payout requirement
  businessAddress?: string; // Tailor-only
  /** Active KYC provider (e.g. `arkyc`, `local`), from GET /me/kyc. */
  provider?: string;
  /** Latest provider session per step, when present. */
  steps?: Partial<Record<KycVerificationStep, KycStepSession | null>>;
  /** What was verified, shown back to the person. */
  legalName?: string | null;
  dateOfBirth?: string | null;
  address?: { line1: string | null; city: string | null; state: string | null } | null;
}

/**
 * A role profile owned by a User, the runtime owner when it is the active role.
 * A User holds at most one Client and one Tailor profile. KYC and identity are
 * per-profile (the backend owns KYC on the profile, not the auth user).
 */
export interface Account {
  id: string;
  role: UserRole;
  user: Client | Tailor | Seller | Curator;
  kyc: AccountKyc;
  identity: PersonIdentity;
  createdAt: string;
  /** True when this profile is managed via a curator grant, not owned (Phase 15D). */
  managed?: boolean;
  /** Grant permissions for a managed profile (catalog/orders/inbox/payouts). */
  scope?: string[];
  /** The owning person's name, shown on managed entries in the switcher. */
  ownerName?: string;
}

/**
 * The auth identity. Owns a Client and/or Tailor profile; the `activeRole`
 * selects which profile is the runtime owner (the account switcher flips it).
 */
export interface User {
  id: string;
  email: string;
  emailVerifiedAt?: string;
  phone?: string;
  phoneVerifiedAt?: string;
  profiles: Account[];
  activeRole: UserRole;
}

/** Fashion ID: ITT-{TYPE}-{SUFFIX}. e.g. ITT-D-4829, ITT-F-2281, ITT-R-1A2B.
 *  Suffixes are short alphanumerics (server-minted; 2–8 chars observed). */
// Design, Fabric, Catalog, Post, User/profile, Ready-made product, Accessory,
// Order (sew job). NOTE: 'R' is doubly used today, ready-made products AND
// rental bookings both mint ITT-R-… ids; flagged to the backend in
// BACKEND_TODO §8.t to disambiguate.
export type FashionIdType = 'D' | 'F' | 'C' | 'P' | 'U' | 'R' | 'A' | 'O' | 'S';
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
  /**
   * The user's own gender. Drives the default `targetGender` chip when this
   * user creates a design / post / market product, and (for Clients) the
   * default content-bias if they opt into single-gender discovery.
   */
  gender?: Gender;
}

export interface Client extends UserProfile {
  role: 'client';
  /** What the Client wants to see in design / market / post feeds. Defaults to 'all'. */
  contentGender?: ContentGenderPref;
  plusSubscriber?: boolean;
  /** The paid plan this profile is on (admin-managed name), or null on Free. */
  plan?: PlanSummary | null;
}

/** What a tailor is, distinct from their `specialisms` (what they make). */
export type TailorType = 'tailor' | 'designer' | 'seller' | 'stylist' | 'fabric-vendor';

export interface Tailor extends UserProfile {
  role: 'tailor';
  /** Public handle for pretty profile URLs (/tailors/@:username). */
  username?: string;
  specialisms: string[];
  /** Predefined tailor type (tailor/designer/seller/…), set at signup/profile. */
  tailorType?: TailorType | null;
  bio?: string;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  avgTurnaroundDays: number;
  startingPrice: number;
  proSubscriber: boolean;
  /** The paid plan this profile is on (admin-managed name), or null on Free. */
  plan?: PlanSummary | null;
  online?: boolean;
  /** On-time delivery reliability, 0–100. Docks effective rating when low. */
  reliabilityScore?: number;
  /**
   * Server-projected KYC tier for public viewers. Mirrors the active-account
   * KYC tier from the auth side; clients can't see the full AccountKyc shape.
   */
  verifiedTier?: KycTier;
}

/**
 * Seller: stocks the marketplace with ready-mades, fabrics, accessories.
 * First-class role alongside Client and Tailor. A Seller does not bid on
 * sew posts or take custom commissions; sales are direct buy + ship.
 */
export interface Seller extends UserProfile {
  role: 'seller';
  /** Public handle for pretty profile URLs (/sellers/@:username). */
  username?: string;
  businessName: string;
  bio?: string;
  /** Aggregate rating across all listings (0..5). */
  rating: number;
  reviewCount: number;
  /** Total units shipped. */
  fulfilledCount: number;
  /** Average days from order to shipment. */
  avgFulfilmentDays: number;
  proSubscriber: boolean;
  /** The paid plan this profile is on (admin-managed name), or null on Free. */
  plan?: PlanSummary | null;
  online?: boolean;
  /** On-time fulfilment reliability, 0..100. */
  reliabilityScore?: number;
  /** Categories the seller stocks, drives discoverability. */
  categories?: string[];
  /** Server-projected KYC tier for public viewers. */
  verifiedTier?: KycTier;
  /** Whether the signed-in viewer follows this seller. */
  following?: boolean;
}

/**
 * Curator: internal-team role. Feeds designs into the discovery library -
 * uploads photos, names them, tags category + sub-category, attributes to a
 * fashion designer (existing or new). Curators don't transact; their work
 * shows up on the public design feed once approved. First-class role so a
 * single Person can hold it alongside Client / Tailor / Seller.
 */
export interface Curator extends UserProfile {
  role: 'curator';
  /** Total designs the curator has submitted. */
  submissionsCount: number;
  /** Submissions accepted into the public library. */
  approvedCount: number;
}

/** Curator submission lifecycle. */
export type CuratorSubmissionStatus = 'pending' | 'approved' | 'rejected';

/**
 * A design submission queued by a curator. The backend resolves the
 * designer reference, attaches it to the public Design library on approval,
 * and stamps moderation metadata. Frontend stays light: this is the shape
 * the curator's queue + form bind to.
 */
export interface CuratorSubmission {
  id: string;
  title: string;
  /** URLs of uploaded images, ordered. First is the hero. */
  images: string[];
  category: string;
  subCategory?: string;
  /** Reference to a known designer entry, or null for a free-text new one. */
  designerId?: string;
  /** Inline designer name. Used when designerId is null (new designer). */
  designerName: string;
  /** Audience tag projected onto the public Design on approval. */
  targetGender?: TargetGender;
  /** Diaspora-market tags projected onto the public Design on approval (diaspora). */
  diaspora?: boolean;
  season?: DesignSeason;
  /** Optional curator notes for the moderator. */
  notes?: string;
  status: CuratorSubmissionStatus;
  createdAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

/**
 * A fashion designer / brand the curator can attribute submissions to. This
 * is intentionally distinct from `Tailor` (Itta tailors), designers here
 * are external attribution metadata, not platform users.
 */
export interface FashionDesigner {
  id: string;
  name: string;
  /** ISO country code or city, optional. */
  origin?: string;
  /** Free-text bio shown on the public design detail page. */
  bio?: string;
}

export type CatalogVisibility = 'public' | 'premium';

/** An uploaded image as both its media id (for submitting) and URL (for display). */
export interface MediaRef {
  id: string;
  url: string;
}

export interface Catalog {
  id: string;
  fashionId: FashionId;
  providerId: string;
  /** Owning tailor's handle (detail endpoints), links to /tailors/@:username. */
  tailorUsername?: string;
  name: string;
  /** Long-form blurb shown on the catalog detail page. */
  description?: string;
  visibility: CatalogVisibility;
  designCount: number;
  /** Owner-dashboard engagement stats. The backend doesn't expose these yet
   *  (BACKEND_TODO: listing engagement counts), optional so the UI renders
   *  0 until the API hydrates them. */
  viewCount?: number;
  bookmarkCount?: number;
  previewSwatches: string[]; // gradient css strings or image urls
  /** The same images as { id, url } refs (detail endpoints), used by the edit screen. */
  previewMedia?: MediaRef[];
  /** Server-set: a premium catalog the viewer can't access; `designs` omitted. */
  locked?: boolean;
  designs?: Design[];
}

/** Product variant, color, material, or other selectable attribute on a product page. */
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
  providerId: string;
  /** Owning tailor's handle (detail endpoints), links to /tailors/@:username. */
  tailorUsername?: string;
  providerName: string;
  title: string;
  /** Long-form blurb shown on the design detail page. */
  description?: string;
  price: number;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  /** Owner-dashboard engagement stats. The backend doesn't expose these yet
   *  (BACKEND_TODO: listing engagement counts), optional so the UI renders
   *  0 until the API hydrates them. */
  viewCount?: number;
  bookmarkCount?: number;
  swatch: string; // gradient or image
  imageUrl?: string; // explicit uploaded image, overrides the auto picsum image
  /** Multiple images for the product carousel (newer field; falls back to imageUrl). */
  images?: string[];
  /** The gallery as { id, url } refs (detail endpoints), used by the edit screen. */
  imageMedia?: MediaRef[];
  /** Selectable variants, typically colour for designs. */
  variants?: ProductVariant[];
  isPremium?: boolean;
  /** Server-set: a premium design the viewer can't fully access (not on Premium). */
  locked?: boolean;
  bookmarked?: boolean;
  /** Audience tag, drives Client content-gender filtering. Unset = unisex (always shows). */
  targetGender?: TargetGender;
  /** A promotion (plan promoted slot) is running for this design. */
  promoted?: boolean;
  /** Listed in the Diaspora market: the tailor will sew and ship it abroad (diaspora). */
  diaspora?: boolean;
  /** Climate the design is made for; only meaningful when `diaspora` is set. */
  season?: DesignSeason;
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
  imageUrl?: string;
  images?: string[];
  /** Marketplace listing id, a fabric is viewed via /marketplace/:listingId. */
  listingId?: string;
  /** Colourway variants, same fabric in different palettes. */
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
  /** Seller-profile id, the key `/sellers/:id` and the marketplace seller filter take. */
  sellerId?: string | null;
  sellerUsername?: string | null;
  sellerName: string;
  sellerLocation?: string;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  /**
   * Seller-controlled visibility flag for the public-facing social-proof
   * row on the product card (sold count + rating displayed together).
   * The two are tied, one switch, both follow. Defaults to `true` on the
   * backend; an undefined value here is treated as visible.
   */
  showSocialProof?: boolean;
  /** Audience tag, drives Client content-gender filtering. Unset = unisex. */
  targetGender?: TargetGender;
}

// ─── Marketplace purchases (buyer orders) ───────────────────────────────────

export type MarketplaceOrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'fulfilling'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

// ─── Rentals ─────────────────────────────────────────────────────────────────
//
// Itta supports renting any fashion item the seller can lend out, dresses,
// suits, traditional wear, jewellery, shoes, bags, accessories. A rental is
// a fixed window (start / end date) with a per-day fee + refundable deposit.
// Items live on their owner (a seller/tailor), checkout reserves the window,
// then the renter collects/returns. Deposit clears back on a clean return;
// the seller can open a damage claim against it on damaged return (renter
// accepts or disputes, disputes escalate via `/disputes`).

export type RentalCategory =
  | 'dress'
  | 'suit'
  | 'traditional'
  | 'jewelry'
  | 'shoes'
  | 'bag'
  | 'accessory';

export interface RentalItem {
  id: string;
  fashionId: FashionId;
  name: string;
  description: string;
  category: RentalCategory;
  swatch: string;
  imageUrl?: string;
  images?: string[];
  /** NGN per day. Fee = pricePerDay × days in the window. */
  pricePerDay: number;
  /** Refundable, charged with the rental fee and held until clean return. */
  deposit: number;
  minDays: number;
  maxDays: number;
  sellerId: string;
  sellerName: string;
  sellerLocation?: string;
  rating?: number;
  reviewCount?: number;
  /** Already-booked windows (renter can't pick dates that overlap). */
  bookedWindows?: { startDate: string; endDate: string }[];
}

export type RentalStatus =
  | 'pending_payment' // booked, awaiting payment confirmation
  | 'confirmed' // paid, deposit on hold
  | 'collected' // renter picked up / received
  | 'returned' // renter dropped off / shipped back
  | 'inspecting' // seller checking before resolution
  | 'completed' // clean return resolved, or damage claim accepted; final
  | 'damage_claimed' // seller filed a partial-or-full damage claim
  | 'disputed' // renter contested the claim; escalated to /disputes
  | 'overdue'
  | 'cancelled';

/**
 * One-sided damage claim filed by the seller after a return. The amount
 * is bounded by the rental's deposit (anything above goes to dispute).
 */
export interface DamageClaim {
  amount: number;
  reason: string;
  photoUrls: string[];
  openedAt: string;
  sellerNotes?: string;
}

/** Renter's contesting message when they don't agree with a damage claim. */
export interface DamageDispute {
  reason: string;
  openedAt: string;
}

export interface Rental {
  id: string;
  fashionId: FashionId;
  itemId: string;
  /** Snapshot of the item at booking time so the rental page renders
   *  even if the source item is delisted or repriced. */
  itemSnapshot: {
    name: string;
    swatch: string;
    imageUrl?: string;
    pricePerDay: number;
    deposit: number;
    category: RentalCategory;
  };
  clientId: string;
  startDate: string;
  endDate: string;
  /** pricePerDay × days. */
  rentalFee: number;
  deposit: number;
  /**
   * Delivery for BOTH rider runs (`rental-out` + `rental-return`), quoted as
   * one round trip at booking (§8.z). Absent on bookings that predate the
   * rider network. Not part of `deposit` — this is never refunded.
   */
  deliveryFee?: number;
  total: number;
  status: RentalStatus;
  paymentReference?: string;
  collectedAt?: string;
  returnedAt?: string;
  createdAt: string;
  /** Stamped on the booking when the renter accepts the current rental
   *  terms (Phase 2). Both are required for a real booking. */
  termsAcceptedAt?: string;
  termsVersion?: string;
  /** Set when the seller opens a damage claim against the deposit. */
  damageClaim?: DamageClaim;
  /** Set when the renter disputes the seller's claim. */
  damageDispute?: DamageDispute;
  /** Links to the escalated dispute record in /disputes/:id. */
  disputeId?: string;
}

/**
 * Versioned rental terms (T&C). The renter agrees to the current version
 * before a booking can be confirmed; the version is stamped on the
 * Rental so the contract is auditable even after the doc is re-published.
 */
export interface RentalTerms {
  /** Stable version string (e.g. `"v1"`, `"2026-06-26"`). */
  version: string;
  /** Plain-text body, rendered scrollable in the acceptance step. */
  content: string;
  publishedAt: string;
  /** Required checkbox clauses the user must explicitly tick. */
  required: { id: string; label: string }[];
}

// ─── Addresses ───────────────────────────────────────────────────────────────

export interface Address {
  id: string;
  label: string | null;
  recipientName: string | null;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: string | null;
  /**
   * Optional coordinates for rider routing. Nigerian addresses are often
   * descriptive rather than geocodable, so a rider must always be able to
   * work from the text address + phone alone; treat these as a bonus, never
   * a requirement (BACKEND_TODO §8.z).
   */
  lat?: number | null;
  lng?: number | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceOrderLine {
  id: string;
  marketListingId: string | null;
  listableType: string;
  listableId: string;
  name: string;
  variant: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

/** A buyer's purchase from one seller, distinct from the sew-job `Order`. */
export interface MarketplaceOrder {
  id: string;
  buyerId: string;
  sellerId: string;
  addressId: string | null;
  shipToProviderId: string | null;
  sewRequestId: string | null;
  subtotal: number;
  shippingFee: number;
  total: number;
  currency: string;
  status: MarketplaceOrderStatus;
  fulfilmentStatus: string;
  paymentReference: string | null;
  /** The courier tracking number the seller entered when marking the order shipped. */
  trackingNumber?: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  refundStatus: string | null;
  refundedAmount: number | null;
  lines: MarketplaceOrderLine[];
  createdAt: string;
  updatedAt: string;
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

/** What a sew request asks for, resolved server-side to a name and picture. */
export interface RequestedDesign {
  id: string | null;
  title: string | null;
  imageUrl: string | null;
}

export type FabricHandling = 'market-purchase' | 'own-fabric' | 'tailor-sources';

/** The marketplace fabric picked for a sew request, as it was listed when picked. */
export interface RequestFabric {
  listingId: string;
  name: string;
  imageUrl: string | null;
  unitPrice: number;
  unit: string | null;
  quantity: number;
  variant: { id: string; label: string } | null;
}

/** The direct request an order came from, with the client's fabric purchase. */
export interface OrderDirectRequest {
  id: string;
  fabricHandling: FabricHandling;
  fabric: RequestFabric | null;
  fabricOrder: { id: string; status: MarketplaceOrderStatus } | null;
}

export interface BudgetSpec {
  kind: 'fixed' | 'open';
  amount?: number;
}

export interface SewRequest {
  id: string;
  fashionId: FashionId;
  clientId: string;
  /** The tailor's user id; link to the tailor with `tailorId`. */
  providerId: string;
  /** The tailor's profile id (`/tailors/:id`). */
  tailorId?: string | null;
  tailorName?: string | null;
  /** The order created when the tailor accepted. */
  orderId?: string | null;
  designReference: DesignReference;
  design?: RequestedDesign | null;
  measurementProfileId: string;
  fabricHandling: FabricHandling;
  fabric?: RequestFabric | null;
  budget: BudgetSpec;
  desiredDeliveryDate?: string; // ISO date
  notes?: string;
  /** Set when the request came from the Diaspora market (diaspora). */
  shipping?: SewRequestShipping;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: string;
}

// ─── Sew Post (public, bid-on) ───────────────────────────────────────────────

export type PostVisualKind = 'upload' | 'design' | 'fabric';

/** A display tile for a sew post: an uploaded photo or a resolved tagged style. */
export interface PostVisual {
  kind: PostVisualKind;
  src?: string; // image URL (uploaded, or resolved-style imageUrl)
  swatch: string;
  label?: string;
  fashionId?: FashionId;
  /** Locally-stubbed demo placeholder, renders via DemoVisualPlaceholder
   *  instead of an <img>. Dropped once real uploads land. */
  isDemo?: boolean;
}

export interface SewPost {
  id: string;
  fashionId: FashionId;
  clientId: string;
  clientName: string;
  /**
   * Poster's avatar URL at post-creation time (denormalized server-side).
   * Without it the post would render with a generated initials avatar
   * that mismatches the user's actual profile picture, the bug the
   * 2026-06-24 fix corrected. Server is responsible for populating this
   * when serving posts.
   */
  clientAvatarUrl?: string;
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
  /** Display tiles (uploads + resolved tagged styles), resolved server-side. */
  visuals?: PostVisual[];
  /** Client-set preference gates for who can place a bid on this post. */
  bidGates?: BidGateSpec;
  /** Audience tag, drives Client content-gender filtering. Unset = unisex. */
  targetGender?: TargetGender;
  /** ISO timestamp set when the client closes the post (no longer accepting
   *  bids). Absent = still active. Server populates via
   *  `PATCH /sew-posts/:id/close`. Frontend uses presence/absence to drive
   *  the Active vs Completed tabs on the user's "My requests" page. */
  closedAt?: string;
}

/** Client-defined eligibility gates. All optional, unset = no restriction. */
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

/** A sew order waits in `pending_payment` from acceptance until the client pays. */
export type OrderStatus = 'pending_payment' | 'active' | 'completed' | 'disputed' | 'cancelled';

// ─── Delivery / logistics ────────────────────────────────────────────────────
//
// Itta runs its own rider network for LOCAL journeys. Every physical handover
// is a Shipment: one item, one pickup, one dropoff, one accountable party.
//
// Before this existed, each side simply declared its own delivery — the
// tailor ticked "delivered", the renter ticked "returned" — so nothing could
// be verified, and the client's "Dispatched / In transit" timeline was
// decorative (no backend events behind it).
//
// `provider` is the seam that keeps this open-ended. v1 carries the four
// local legs with 'itta-rider' and leaves interstate marketplace parcels on
// 'self-declared'; a third-party courier drops in later as another provider
// without re-cutting the order state machine.

/** One physical journey. The first four are rider-carried in v1. */
export type DeliveryLeg =
  | 'fabric-to-tailor' // seller → tailor, materials for a sew job
  | 'garment-to-client' // tailor → client, the finished piece
  | 'rental-out' // owner → renter
  | 'rental-return' // renter → owner
  | 'parcel-to-buyer'; // seller → buyer, marketplace (self-declared in v1)

export type ShipmentProvider = 'itta-rider' | 'self-declared' | 'third-party';

export type ShipmentStatus =
  | 'draft' // the order exists; the handover isn't offered to riders yet
  | 'unassigned' // offered to the pool, nobody has accepted
  | 'assigned' // a rider accepted and is heading to pickup
  | 'picked-up' // collected, proof captured at origin
  | 'in-transit'
  | 'delivered' // proof captured at destination
  | 'failed' // attempted, could not complete — see failureReason
  | 'cancelled';

export type RiderVehicle = 'bike' | 'car' | 'van' | 'foot';

/** One end of a shipment: who hands over, or who receives. */
export interface ShipmentParty {
  role: 'client' | 'tailor' | 'seller' | 'rider';
  id: string;
  name: string;
  /** Riders need to phone ahead; this is the single most-used field. */
  phone?: string | null;
  address?: Address | null;
  /** Free-text landmark help ("blue gate opposite the mosque"). */
  directions?: string | null;
}

/**
 * Evidence captured at a handover. Rentals need this at BOTH ends: the
 * deposit and damage-claim window turn on the item's condition when it left
 * versus when it came back, so photos are required on rental legs.
 */
export interface ProofOfDelivery {
  capturedAt: string;
  /** Uploaded-media ids. Required on rental legs, optional elsewhere. */
  photos: string[];
  recipientName?: string | null;
  note?: string | null;
  /** Where the device was, when it allowed it. Never required. */
  lat?: number | null;
  lng?: number | null;
}

/** Append-only audit trail; what the client's timeline actually renders. */
export interface ShipmentEvent {
  id: string;
  status: ShipmentStatus;
  at: string;
  note?: string | null;
  /** Who caused it — a rider action, an ops override, or the system. */
  byRole?: 'rider' | 'admin' | 'system' | null;
  byName?: string | null;
}

export interface Shipment {
  id: string;
  /** ITT-S-… — the code a rider and a tailor read to each other at handover. */
  fashionId: FashionId;
  leg: DeliveryLeg;
  provider: ShipmentProvider;
  status: ShipmentStatus;

  /** Exactly one of these is set, naming what is being moved. */
  orderId?: string | null; // sew order (fabric-to-tailor, garment-to-client)
  rentalId?: string | null; // rental booking (rental-out, rental-return)
  marketplaceOrderId?: string | null; // parcel-to-buyer

  /** What the rider is carrying, in words they can check against. */
  itemSummary: string;

  pickup: ShipmentParty;
  dropoff: ShipmentParty;
  rider?: ShipmentParty | null;

  /** What the rider earns for this run. Distinct from the buyer's shippingFee. */
  riderFee: number;
  distanceKm?: number | null;

  requestedAt: string;
  assignedAt?: string | null;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  /** When the run should be completed by; drives the ops board's urgency. */
  dueBy?: string | null;

  proofPickup?: ProofOfDelivery | null;
  proofDropoff?: ProofOfDelivery | null;

  failureReason?: string | null;
  events: ShipmentEvent[];
}

/** A rider profile. Admin-provisioned; riders never self-register. */
export interface Rider extends UserProfile {
  role: 'rider';
  vehicle: RiderVehicle;
  plateNumber?: string | null;
  /** Riders only receive offers while online. */
  online: boolean;
  /** A rider carries one run at a time in v1. */
  activeShipmentId?: string | null;
  city: string;
  completedRuns: number;
  /** 1..5, same shape as tailor ratings. */
  rating: number;
  failedRuns: number;
}

// ─── Disputes ────────────────────────────────────────────────────────────────
// Direct messaging between Client and Tailor is intentionally not supported.
// All structured contact about an order goes through a dispute thread, which
// is admin-mediated (the "Itta moderation" party). Both sides can post but
// the channel is framed as a formal grievance, not a chat.

export type DisputeCategory =
  | 'late-delivery'
  | 'wrong-size-or-fit'
  | 'quality-issue'
  | 'damaged-or-defective'
  | 'no-show'
  | 'refund-request'
  | 'other';

export type DisputeStatus =
  | 'open'
  | 'under-review'
  | 'awaiting-info'
  | 'resolved-refund'
  | 'resolved-no-action'
  | 'closed';

// A delivery dispute can be against the rider or the seller, so both are
// parties now. Rendering already handles this: partyMeta()'s fallback keys
// off authorName, not a hardcoded role.
export type DisputeParty = 'client' | 'tailor' | 'seller' | 'rider' | 'admin';

export interface DisputeMessage {
  id: string;
  party: DisputeParty;
  authorId: string;
  authorName: string;
  body: string;
  photos?: string[];
  at: string;
  /** When admin changes the dispute status as part of their message. */
  statusChange?: DisputeStatus;
}

export interface Dispute {
  id: string;
  orderId: string;
  openedBy: 'client' | 'tailor';
  openedById: string;
  category: DisputeCategory;
  status: DisputeStatus;
  /** Admin's final remarks when the dispute is resolved. */
  resolution?: string;
  refundAmount?: number;
  createdAt: string;
  updatedAt: string;
  messages: DisputeMessage[];
}

export interface Order {
  id: string;
  fashionId: FashionId;
  sewRequestId: string;
  /** Set on the order detail when it came from a direct request. */
  directRequest?: OrderDirectRequest | null;
  clientId: string;
  providerId: string;
  providerName: string;
  tailorAvatarInitials: string;
  /** Tailor's avatar URL (server-hydrated); null when unset, fall back to initials. */
  tailorAvatar?: string | null;
  title: string;
  /** Picture of the requested piece; null when the request carried none. */
  imageUrl?: string | null;
  price: number;
  /**
   * Delivery for the `garment-to-client` run, quoted and LOCKED at bid
   * acceptance and charged to the client (§8.z). Contains the rider's fee
   * plus Itta's margin — see `utils/delivery-pricing.ts`. Absent on orders
   * placed before the rider network, which stay self-declared.
   *
   * Locked, not live: rate/surge drift between acceptance and pickup is
   * absorbed by the platform, and a cancellation before shipping refunds
   * this in full.
   */
  deliveryFee?: number;
  /**
   * Where the finished piece goes. A sew order carried NO address before the
   * rider network (the tailor arranged delivery privately), so this is
   * absent on older orders. Collected in the hard-stop sheet at acceptance.
   */
  deliveryAddressId?: string | null;
  /**
   * Snapshot of that address as agreed, so the run isn't re-pointed if the
   * client later edits or deletes the saved address.
   */
  deliveryAddress?: Address | null;
  status: OrderStatus;
  /** What the client pays to start the order: price plus delivery fee. */
  amountDue?: number;
  /** When the client paid; null while the order awaits payment. */
  paidAt?: string | null;
  currentStage: MilestoneStage;
  /** Whether the client has already left a review (hides the review CTA). */
  reviewed?: boolean;
  milestones: Milestone[];
  startedAt: string;
  etaDays?: number;
  /** Tailor's promised completion date (from the accepted bid). */
  promisedDate?: string;
  /** Snapshot of the bid's original promised date, captured at acceptance so
   *  later extensions can't erase the original target for reliability calc. */
  originalPromisedDate?: string;
  /**
   * Client-set absolute customer cutoff. Delivery after this counts as breach.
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
  /** Tailor's proposed new promised date. */
  toPromisedDate: string;
  /** Optional Tailor-provided reason. */
  reason?: string;
  requestedAt: string;
  status: ExtensionStatus;
  respondedAt?: string;
  /** Optional Client note left when approving/denying. */
  sewerNote?: string;
  /**
   * Set when the Client approves *and* shifts the hard-stop too (because the
   * new promised date would otherwise push past the current hard-stop).
   */
  newHardStopDate?: string;
}

// ─── Measurement ─────────────────────────────────────────────────────────────
//
// A comprehensive set of body measurements covering tailoring needs across
// menswear, womenswear, and traditional Nigerian dress. Grouped by region
// (torso / arms / legs / head) in the ZONES fixture for sectioned rendering.
// Always stored in cm internally; the profile's `unitPreference` controls
// how values are entered + displayed.

export type MeasurementZone =
  // Torso
  | 'neck'
  | 'shoulder'
  | 'across-chest'
  | 'across-back'
  | 'bust'
  | 'underbust'
  | 'waist'
  | 'hip'
  | 'back-length'
  | 'front-length'
  // Arms
  | 'sleeve'
  | 'upper-arm'
  | 'forearm'
  | 'wrist'
  | 'hand-length'
  | 'hand-circumference'
  // Legs
  | 'outseam'
  | 'inseam'
  | 'rise'
  | 'thigh'
  | 'knee'
  | 'lower-leg-length'
  | 'calf'
  | 'ankle'
  | 'foot-length'
  // Head
  | 'head-circumference';

export interface MeasurementProfile {
  id: string;
  clientId: string;
  label: string; // "Current", "Formal Wear"
  isDefault: boolean;
  values: Partial<Record<MeasurementZone, number>>; // stored in cm
  /**
   * Per-zone photo-estimate state, server-owned so the "verify this"
   * signal follows the account across devices. Present on zones the
   * scan pre-filled that the user hasn't confirmed/updated yet;
   * cleared server-side when a zone is written or confirmed.
   * Optional until the backend ships it (see BACKEND_TODO §8.n) -
   * the store falls back to a device-local copy meanwhile.
   */
  estimatedZones?: Partial<Record<MeasurementZone, 'high' | 'low'>>;
  unitPreference: 'cm' | 'in';
  updatedAt: string;
}

// ─── Bid (Tailor offer on a Sew Post) ─────────────────────────────────────

export interface Bid {
  id: string;
  fashionId: FashionId;
  postId: string;
  providerId: string;
  providerName: string;
  providerRating: number;
  providerProSubscriber: boolean;
  providerAvatarSwatch: string; // gradient css
  amount: number;
  estimatedDays: number;
  message: string;
  portfolioSampleSwatches?: string[];
  createdAt: string;
  status: 'pending' | 'shortlisted' | 'accepted' | 'declined';
}

// ─── Review (Client → Tailor after completed order) ────────────────────────

export interface Review {
  id: string;
  providerId: string;
  orderId: string;
  clientName: string;
  clientInitials: string;
  rating: number; // 0–5
  body: string;
  garmentTag?: string; // e.g. "Agbada"
  /** Garment photos attached to the review (data URLs / URLs). */
  photos?: string[];
  createdAt: string;
  providerReply?: string;
}

// ─── Portfolio item (image card in a Tailor's portfolio) ──────────────────

export interface PortfolioItem {
  id: string;
  providerId: string;
  swatch: string; // gradient or image
  /** Uploaded photo of the piece; falls back to the swatch when absent. */
  imageUrl?: string | null;
  /** Display order on the profile (ascending). */
  position?: number;
  caption?: string;
  garmentTag?: string;
  postedAt: string;
  /** Audience tag, drives Client content-gender filtering. Unset = unisex. */
  targetGender?: TargetGender;
}

// ─── Notification ────────────────────────────────────────────────────────────

export type NotificationKind =
  | 'milestone'
  | 'bid'
  | 'request'
  | 'message'
  | 'system'
  | 'order'
  | 'delivery';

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

// ─── ActivityEvent (Client dashboard feed) ────────────────────────────────────

export type ActivityKind =
  | 'bid-received'
  | 'milestone-reached'
  | 'order-accepted'
  | 'order-completed'
  | 'design-saved'
  | 'tailor-followed'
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
// Three orthogonal scores: XP/tier (reputation, value-only, losable for tailors),
// coins (spendable engagement currency), streak (daily habit). Server-authoritative;
// the client displays + celebrates only. See GAMIFICATION_PLAN.md.

/** Client gem ladder (loyalty / buyer-trust). */
export type ClientTierKey = 'silver' | 'gold' | 'diamond';
/** Tailor craft ladder (maker reputation). */
export type TailorTierKey = 'apprentice' | 'tailor' | 'master' | 'couturier' | 'atelier';
/** Seller retail ladder (storefront reputation). */
export type SellerTierKey = 'stall' | 'vendor' | 'merchant' | 'premier';
export type TierKey = ClientTierKey | TailorTierKey | SellerTierKey;

/** Maintenance gates a tailor must *currently* meet to hold a tier (losable). */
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
  xpFloor: number; // monotonic unlock, never lost
  gates?: TierGates; // current maintenance requirements (drives decay)
  tone: 'gold' | 'teal' | 'coral' | 'navy' | 'plum'; // badge colour token
}

/** Events the rules engine consumes. Value events grant XP; engagement events grant coins only. */
export type GamificationEventType =
  | 'app-open'
  | 'design-saved'
  | 'marketplace-viewed'
  | 'tailor-viewed'
  | 'tailor-followed'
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
  /** Idempotency key, the same key is never applied twice. */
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
  reliability: number; // mirrors Tailor.reliabilityScore
  rating: number; // mirrors Tailor.rating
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
  /** Moments engine, pending prompts (tier-ups, streak saves, reward nudges). */
  prompts: MomentPrompt[];
  /** Suppression list, prompts dismissed; same id won't re-fire for ~24h. */
  dismissedPromptIds: string[];
  /** Coin-store ownership (Track D, Phase 5). */
  inventory: GamificationInventory;
  updatedAt: string;
}

// ─── Moments engine (Phase 3, Track B) ───────────────────────────────────────

export type MomentKind = 'tier-up' | 'streak-save' | 'reward-ready' | 'invite-prompt';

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
  /** Active boosts (post / listing), server-owned in prod; mock stamp here. */
  activeBoosts: ActiveBoost[];
}

export interface ActiveBoost {
  id: string;
  kind: 'sew-post' | 'tailor-listing';
  targetId: string;
  startedAt: string;
  expiresAt: string;
}

// ─── Referrals (Phase 4, Track C) ────────────────────────────────────────────

export type ReferralStatus = 'pending' | 'converted' | 'expired';

export interface ReferralRecord {
  id: string;
  referrerId: string;
  /** Referee identity, Fashion-ID share if not yet a user; user id once they sign up. */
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

// ─── Support (Phase 9) ───────────────────────────────────────────────────────

export type SupportTicketKind = 'question' | 'suggestion' | 'problem' | 'rating';
export type SupportTicketStatus = 'open' | 'in-progress' | 'resolved' | 'closed';

export interface SupportTicket {
  id: string;
  kind: SupportTicketKind;
  subject: string | null;
  category: string | null;
  message: string;
  /** 1–5 score; only set when `kind` is `rating`. */
  rating: number | null;
  status: SupportTicketStatus;
  /** Admin reply, once triaged. */
  response: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Moderation: reports + blocks (Phase 7) ──────────────────────────────────

export type ReportTargetType = 'tailor' | 'client' | 'sew-post' | 'review';
export type ReportReason =
  | 'spam'
  | 'inappropriate'
  | 'scam'
  | 'harassment'
  | 'counterfeit'
  | 'other';
export type ReportStatus = 'pending' | 'reviewing' | 'actioned' | 'dismissed';

export interface Report {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  /** Admin resolution note, once triaged. */
  resolution: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A blocked account, as surfaced in the blocked-accounts management list. */
export interface BlockedAccount {
  /** Block row id. */
  id: string;
  /** Blocked user's id. */
  userId: string;
  name: string;
  /** The blocked account's tailor-profile id, if any. */
  providerId: string | null;
  /** The blocked account's client-profile id, if any. */
  clientId: string | null;
  createdAt: string;
}
