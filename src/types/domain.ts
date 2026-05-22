export type UserRole = 'customer' | 'fashioneer';

export type JobStatus =
  | 'pending'
  | 'in_progress'
  | 'ready_for_fitting'
  | 'completed';

export type SewRequestStatus = 'open' | 'matched' | 'closed';

export interface UserProfile {
  id: string;
  name: string;
  location: string;
  email?: string | undefined;
  phone?: string | undefined;
  avatarUrl?: string | undefined;
  rating?: number | undefined;
}

export interface CustomerProfile extends UserProfile {
  measurementCode?: string | undefined;
  gender?: string | undefined;
  birthday?: string | undefined;
  countryRegion?: string | undefined;
}

export interface FashioneerProfile extends UserProfile {
  specialties?: string[] | undefined;
  serviceInfo?: string | undefined;
  verified?: boolean | undefined;
}

export interface MeasurementRecord {
  id: string;
  label: string;
  values: Record<string, string | number>;
  updatedAt: string;
  code?: string | undefined;
  photoUrl?: string | undefined;
}

export interface DesignItem {
  id: string;
  title: string;
  price: number;
  imageUrl?: string | undefined;
  imageRatio?: string | number | undefined;
  rating?: number | undefined;
  sewedCount?: number | undefined;
  audience?: 'men' | 'women' | 'kids' | 'unisex' | undefined;
  location?: string | undefined;
  category?: string | undefined;
  sizes?: string[] | undefined;
  tag?: string | undefined;
  description?: string | undefined;
  images?: string[] | undefined;
  isBookmarked?: boolean | undefined;
  designerName?: string | undefined;
}

export interface SewRequest {
  id: string;
  title: string;
  notes?: string | undefined;
  images?: string[] | undefined;
  attachedDesignIds?: string[] | undefined;
  attachedFabricId?: string | undefined;
  attachedFabricTag?: string | undefined;
  attachedFabricImage?: string | undefined;
  fabricIntent?: 'market_purchase' | 'fashioneer_source' | 'customer_upload' | 'none' | undefined;
  fabric?: string | undefined;
  color?: string | undefined;
  occasion?: string | undefined;
  budgetMin?: number | undefined;
  budgetMax?: number | undefined;
  status: SewRequestStatus;
  createdAt: string;
  location?: string | undefined;
}

export type RequestItem = SewRequest;

export interface Job {
  id: string;
  title: string;
  status: JobStatus;
  startDate?: string | undefined;
  dueDate?: string | undefined;
  hardStopDate?: string | undefined;
  progress?: number | undefined;
  customerName?: string | undefined;
  fashioneerName?: string | undefined;
  selectedBidId?: string | undefined;
  seweeId?: string | undefined;
  fashioneerId?: string | undefined;
  durationDays?: number | undefined;
  endDate?: string | undefined;
  progressUpdates?: ProgressUpdate[] | undefined;
}

export interface MeasurementCodeLookup {
  code: string;
  values: Record<string, string | number>;
  photoUrl?: string | undefined;
}

export interface FabricItem {
  id: string;
  name: string;
  tag: string;
  imageUrl?: string | undefined;
  pricePerUnit?: number | undefined;
  tags?: string[] | undefined;
  description?: string | undefined;
  isBookmarked?: boolean | undefined;
}

export interface Bid {
  id: string;
  requestId: string;
  fashioneerId: string;
  fashioneerName: string;
  amount: number;
  durationDays: number;
  message?: string | undefined;
  createdAt: string;
  viewedBySewee?: boolean | undefined;
}

export type NotificationType =
  | 'BID_VIEWED'
  | 'BID_ACCEPTED'
  | 'JOB_STATUS_UPDATED'
  | 'EXTENSION_REQUESTED';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read?: boolean | undefined;
  meta?: Record<string, string> | undefined;
}

export type ActivityType =
  | 'REQUEST_CREATED'
  | 'DESIGN_ATTACHED'
  | 'DESIGN_REMOVED'
  | 'FABRIC_ATTACHED'
  | 'BID_RECEIVED'
  | 'BID_VIEWED'
  | 'BID_ACCEPTED'
  | 'JOB_PROGRESS_UPDATED'
  | 'JOB_COMPLETED';

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  title: string;
  description?: string | undefined;
  createdAt: string;
  icon?: string | undefined;
  meta?: Record<string, string> | undefined;
}

export interface ProgressUpdate {
  id: string;
  jobId: string;
  preset: string;
  note?: string | undefined;
  photos?: string[] | undefined;
  createdAt: string;
}
