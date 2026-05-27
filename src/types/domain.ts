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

export interface Design {
  id: string;
  fashionId: FashionId;
  catalogId: string;
  fashionerId: string;
  fashionerName: string;
  title: string;
  price: number;
  rating?: number;
  swatch: string; // gradient or image
  imageUrl?: string; // explicit uploaded image — overrides the auto picsum image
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
}

// ─── Order ───────────────────────────────────────────────────────────────────

export type MilestoneStage =
  | 'request-accepted'
  | 'fabric-received'
  | 'cutting-started'
  | 'sewing-in-progress'
  | 'ready-for-fitting'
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

export type NotificationKind =
  | 'milestone'
  | 'bid'
  | 'request'
  | 'message'
  | 'system'
  | 'order';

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
