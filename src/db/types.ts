import type { CollectionSlug, ProductCategory, ProductSpecs, SizeOption } from '../types/store';

export type AdminProductStatus = 'published' | 'draft';

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  colorName: string;
  colorHex: string;
  size: SizeOption;
  stock: number;
  reservedStock: number;
  lowStockThreshold: number;
}

export interface StoreProductRecord {
  id: string;
  slug: string;
  skuPrefix: string;
  name: string;
  shortTag?: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: ProductCategory;
  collections: CollectionSlug[];
  tags: string[];
  sizes: SizeOption[];
  colors: {
    name: string;
    hex: string;
    images: string[];
  }[];
  status: AdminProductStatus;
  inStock: boolean;
  lowStock?: boolean;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  isFeatured?: boolean;
  popularityScore: number;
  releasedAt: string;
  createdAt: string;
  updatedAt: string;
  specs: ProductSpecs;
}

export interface CategoryRecord {
  id: string;
  slug: ProductCategory;
  name: string;
  tagline: string;
  image: string;
  active: boolean;
}

export interface CollectionRecord {
  id: string;
  slug: CollectionSlug;
  title: string;
  eyebrow: string;
  description: string;
  image: string;
  featured: boolean;
  active: boolean;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  productName: string;
  variantId: string;
  sku: string;
  variantLabel: string;
  delta: number;
  previousStock: number;
  newStock: number;
  reason: 'manual_adjustment' | 'order_placed' | 'order_cancelled' | 'return_restock' | 'initial_seed';
  referenceId?: string;
  actor: string;
  createdAt: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned'
  | 'Refunded';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded' | 'Partially Refunded';

export type RefundStatus = 'None' | 'Pending' | 'Processing' | 'Successful' | 'Failed';

export type ShipmentStatus =
  | 'Pending Creation'
  | 'Shipment Created'
  | 'Pickup Scheduled'
  | 'Picked Up'
  | 'In Transit'
  | 'Reached Destination Hub'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Delivery Attempted'
  | 'Delivery Failed'
  | 'RTO'
  | 'Cancelled';

export interface OrderAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string;
  variantId: string;
  sku: string;
  slug: string;
  name: string;
  colorName: string;
  colorHex: string;
  size: SizeOption;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  image: string;
}

export interface OrderTimelineEvent {
  id: string;
  status: string;
  note: string;
  actor: string;
  timestamp: string;
}

export interface OrderRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: OrderAddress;
  items: OrderItemRecord[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingStatus: ShipmentStatus;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  transactionId: string;
  gatewayOrderId: string;
  provider: 'Razorpay';
  mode: 'DEMO' | 'PRODUCTION';
  orderId: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: 'UPI' | 'Card' | 'NetBanking' | 'Wallet' | 'COD';
  status: PaymentStatus;
  refundStatus: RefundStatus;
  refundedAmount: number;
  signatureVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentEventRecord {
  id: string;
  shipmentId: string;
  status: ShipmentStatus;
  location: string;
  description: string;
  timestamp: string;
}

export interface ShipmentRecord {
  id: string;
  orderId: string;
  provider: 'Shiprocket';
  mode: 'DEMO' | 'PRODUCTION';
  courier: string;
  awbNumber: string;
  status: ShipmentStatus;
  estimatedDelivery: string;
  events: ShipmentEventRecord[];
  createdAt: string;
  updatedAt: string;
}

export type CouponDiscountType = 'percentage' | 'fixed' | 'free_shipping';

export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number;
  startDate: string;
  expiryDate: string;
  totalUsageLimit: number;
  perCustomerLimit: number;
  applicableCategories: ProductCategory[];
  applicableProductIds: string[];
  active: boolean;
  usedCount: number;
  createdAt: string;
}

export interface CouponRedemption {
  id: string;
  couponId: string;
  couponCode: string;
  orderId: string;
  customerId: string;
  discountApplied: number;
  redeemedAt: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  registeredAt: string;
  addresses: OrderAddress[];
  status: 'Active' | 'VIP' | 'Blocked';
  notes?: string;
}

export type TicketCategory =
  | 'Order Issues'
  | 'Payment Issues'
  | 'Delivery Issues'
  | 'Returns'
  | 'Refunds'
  | 'Product Questions'
  | 'General Enquiries';

export type TicketPriority = 'Low' | 'Normal' | 'High' | 'Urgent';

export type TicketStatus =
  | 'Open'
  | 'In Progress'
  | 'Waiting for Customer'
  | 'Resolved'
  | 'Closed';

export interface SupportMessageRecord {
  id: string;
  ticketId: string;
  senderType: 'customer' | 'admin' | 'internal_note';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  id: string;
  customerId?: string;
  customerName: string;
  customerEmail: string;
  orderId?: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  messages: SupportMessageRecord[];
  createdAt: string;
  updatedAt: string;
}

export type ReturnStatus =
  | 'Requested'
  | 'Approved'
  | 'Rejected'
  | 'Pickup Scheduled'
  | 'Returned'
  | 'Completed';

export interface ReturnRequestRecord {
  id: string;
  orderId: string;
  customerId: string;
  customerName: string;
  reason: string;
  itemsSummary: string;
  refundAmount: number;
  status: ReturnStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RefundRecord {
  id: string;
  returnId?: string;
  orderId: string;
  paymentId: string;
  amount: number;
  status: 'Pending' | 'Processing' | 'Successful' | 'Failed';
  mode: 'DEMO' | 'PRODUCTION';
  referenceId: string;
  reason: string;
  createdAt: string;
}

export interface HomepageCMSContent {
  announcementMessages: string[];
  heroEyebrow: string;
  heroHeading: string;
  heroDescription: string;
  heroImage: string;
  heroPrimaryCtaText: string;
  heroPrimaryCtaLink: string;
  heroSecondaryCtaText: string;
  heroSecondaryCtaLink: string;
  featuredEyebrow: string;
  featuredTitle: string;
  featuredDescription: string;
  featuredImage: string;
  featuredCtaText: string;
  featuredCtaLink: string;
  showNewArrivals: boolean;
  newArrivalsTitle: string;
  showBestsellers: boolean;
  bestsellersTitle: string;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  promoBannerLink: string;
}

export interface StoreSettingsRecord {
  storeName: string;
  storeEmail: string;
  contactPhone: string;
  currency: 'INR';
  storeAddress: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  shippingPolicy: string;
  returnPolicy: string;
  privacyPolicy: string;
  termsPolicy: string;
  socialInstagram: string;
  socialYouTube: string;
  socialTwitter: string;
  razorpayMode: 'DEMO' | 'PRODUCTION';
  razorpayKeyIdPublic: string;
  shiprocketMode: 'DEMO' | 'PRODUCTION';
  shiprocketPickupLocation: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
  active: boolean;
}

export interface AdminUserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: 'super_admin';
  lastLoginAt: string;
}

export interface StoreDatabaseState {
  products: StoreProductRecord[];
  variants: ProductVariant[];
  categories: CategoryRecord[];
  collections: CollectionRecord[];
  inventoryTransactions: InventoryTransaction[];
  customers: CustomerRecord[];
  orders: OrderRecord[];
  payments: PaymentRecord[];
  shipments: ShipmentRecord[];
  coupons: CouponRecord[];
  couponRedemptions: CouponRedemption[];
  supportTickets: SupportTicketRecord[];
  returns: ReturnRequestRecord[];
  refunds: RefundRecord[];
  cms: HomepageCMSContent;
  settings: StoreSettingsRecord;
  newsletterSubscribers: NewsletterSubscriber[];
  adminProfile: AdminUserProfile;
}
