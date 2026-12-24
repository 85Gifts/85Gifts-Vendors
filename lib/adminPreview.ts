import {
  DashboardStats,
  AdminEvent,
  WalletTransaction,
  SettlementWallet,
  SettlementStats,
  SettlementTransaction,
  FeeConfig,
  AdminUser,
} from '@/app/types/admin'
import type { OperationRequest } from '@/app/types/operationRequest'
import type { Category } from '@/app/types/category'
import type {
  AdminOrderDetail,
  AdminOrderListItem,
  DispatchLogisticsBody,
  DispatchLogisticsResult,
  LogisticsPrefill,
  LogisticsTrack,
} from '@/app/types/adminOrder'

export const ADMIN_PREVIEW =
  process.env.NEXT_PUBLIC_ADMIN_PREVIEW === 'true'

export const previewAdminUser: AdminUser = {
  _id: '665f4c7b89c0a8f7e55d1001',
  userName: 'superadmin',
  email: 'admin@example.com',
  role: 'superAdmin',
  lastLogin: '2026-08-17T06:45:00.000Z',
}

export const previewStats: DashboardStats = {
  totalVendors: 120,
  totalPublishedEvents: 45,
  pendingEventReviews: 8,
  totalBookings: 1500,
  paidBookingsRevenue: 2500000,
  pendingWithdrawalsCount: 3,
  pendingWithdrawalsAmount: 150000,
  newVendorsLast30Days: 12,
}

export const previewEvents: AdminEvent[] = [
  {
    _id: '665f4c7b89c0a8f7e55d6001',
    name: 'Lagos Tech Summit 2026',
    description: 'Annual gathering of Nigeria&apos;s technology leaders, startups and investors.',
    category: 'tech',
    status: 'pending_review',
    startAt: '2026-09-12T09:00:00.000Z',
    endAt: '2026-09-12T18:00:00.000Z',
    emoji: '🖥️',
    location: { venue: 'Landmark Centre', city: 'Victoria Island', state: 'Lagos' },
    vendor: { _id: '665f4c7b89c0a8f7e55d2001', name: 'Adeola Martins', businessName: 'TechNation Events', email: 'adeola@technation.ng' },
    totalCapacity: 1500,
    totalSold: 812,
    tiers: [
      { name: 'General', price: 15000, capacity: 1000, sold: 620 },
      { name: 'VIP', price: 45000, capacity: 300, sold: 142 },
      { name: 'Table of 10', price: 400000, capacity: 200, sold: 50 },
    ],
    createdAt: '2026-08-10T10:00:00.000Z',
    updatedAt: '2026-08-17T06:45:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d6002',
    name: 'Naija Food Festival',
    description: 'A weekend celebrating Nigerian cuisine, street food and local vendors.',
    category: 'food',
    status: 'published',
    startAt: '2026-09-05T11:00:00.000Z',
    endAt: '2026-09-06T22:00:00.000Z',
    emoji: '🍲',
    location: { venue: 'Tafawa Balewa Square', city: 'Lagos Island', state: 'Lagos' },
    vendor: { _id: '665f4c7b89c0a8f7e55d2002', name: 'Chioma Eze', businessName: 'Chow & Co', email: 'chioma@chowco.ng' },
    totalCapacity: 3000,
    totalSold: 2450,
    tiers: [
      { name: 'Entry', price: 5000, capacity: 2000, sold: 1800 },
      { name: 'Family Pack', price: 18000, capacity: 1000, sold: 650 },
    ],
    createdAt: '2026-07-02T09:00:00.000Z',
    updatedAt: '2026-08-01T08:00:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d6003',
    name: 'Nightingale Live in Abuja',
    description: 'Intimate acoustic session with the award-winning afro-soul artist.',
    category: 'music',
    status: 'pending_review',
    startAt: '2026-10-03T19:00:00.000Z',
    endAt: '2026-10-03T22:30:00.000Z',
    emoji: '🎤',
    location: { venue: 'Congress Hall', city: 'Central Business District', state: 'Abuja' },
    vendor: { _id: '665f4c7b89c0a8f7e55d2003', name: 'Tunde Bakare', businessName: 'Tunde Productions', email: 'tunde@tundeprod.ng' },
    totalCapacity: 800,
    totalSold: 0,
    tiers: [
      { name: 'Standard', price: 25000, capacity: 500, sold: 0 },
      { name: 'Premium', price: 60000, capacity: 200, sold: 0 },
      { name: 'VIP Circle', price: 120000, capacity: 100, sold: 0 },
    ],
    createdAt: '2026-08-15T14:00:00.000Z',
    updatedAt: '2026-08-16T09:00:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d6004',
    name: 'Fashion Week Lagos Runway',
    description: 'See the latest collections from rising African designers on the runway.',
    category: 'fashion',
    status: 'rejected',
    startAt: '2026-11-20T16:00:00.000Z',
    endAt: '2026-11-22T22:00:00.000Z',
    emoji: '👗',
    location: { venue: 'Eko Hotel', city: 'Victoria Island', state: 'Lagos' },
    vendor: { _id: '665f4c7b89c0a8f7e55d2004', name: 'Amaka Obi', businessName: 'StyleHaus', email: 'amaka@stylehaus.ng' },
    totalCapacity: 1200,
    totalSold: 0,
    rejectionReason: 'Missing liability insurance certificate. Please re-upload and resubmit.',
    tiers: [
      { name: 'Front Row', price: 75000, capacity: 400, sold: 0 },
      { name: 'Back Row', price: 25000, capacity: 800, sold: 0 },
    ],
    createdAt: '2026-08-05T12:00:00.000Z',
    updatedAt: '2026-08-11T10:00:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d6005',
    name: 'Kiddies Funfair & Carnival',
    description: 'A family day out with games, rides, magic shows and face painting.',
    category: 'family',
    status: 'published',
    startAt: '2026-09-19T10:00:00.000Z',
    endAt: '2026-09-19T18:00:00.000Z',
    emoji: '🎪',
    location: { venue: 'Millennium Park', city: 'Garki', state: 'Abuja' },
    vendor: { _id: '665f4c7b89c0a8f7e55d2005', name: 'Sara Yusuf', businessName: 'Sara&apos;s Play Co', email: 'sara@playco.ng' },
    totalCapacity: 600,
    totalSold: 489,
    tiers: [
      { name: 'Child', price: 3000, capacity: 300, sold: 260 },
      { name: 'Adult', price: 7000, capacity: 300, sold: 229 },
    ],
    createdAt: '2026-06-25T08:00:00.000Z',
    updatedAt: '2026-08-02T07:30:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d6006',
    name: 'Pan-African Art Expo',
    description: 'Multi-day gallery of contemporary painting, sculpture and digital art.',
    category: 'art',
    status: 'draft',
    startAt: '2026-12-05T12:00:00.000Z',
    endAt: '2026-12-07T20:00:00.000Z',
    emoji: '🖼️',
    location: { venue: 'National Arts Theatre', city: 'Surulere', state: 'Lagos' },
    vendor: { _id: '665f4c7b89c0a8f7e55d2006', name: 'Femi Ade', businessName: 'Gallery 85', email: 'femi@gallery85.ng' },
    totalCapacity: 900,
    totalSold: 0,
    tiers: [{ name: 'Day Pass', price: 10000, capacity: 900, sold: 0 }],
    createdAt: '2026-08-18T16:00:00.000Z',
    updatedAt: '2026-08-18T16:00:00.000Z',
  },
]

export const previewWalletTransactions: WalletTransaction[] = [
  {
    _id: '665f4c7b89c0a8f7e55d7001',
    wallet: '665f4c7b89c0a8f7e55d7009',
    vendor: { _id: '665f4c7b89c0a8f7e55d2001', name: 'Adeola Martins', businessName: 'TechNation Events', email: 'adeola@technation.ng' },
    type: 'credit',
    category: 'sale',
    amount: 765000,
    currency: 'NGN',
    balanceBefore: 235000,
    balanceAfter: 1000000,
    status: 'completed',
    reference: 'VND-M1A20K-8F3B2Q',
    description: 'Ticket sale earnings — Naija Food Festival',
    metadata: { bookingReference: 'EVT-000245' },
    processedAt: '2026-08-16T18:45:00.000Z',
    createdAt: '2026-08-16T18:45:00.000Z',
    updatedAt: '2026-08-16T18:45:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d7002',
    wallet: '665f4c7b89c0a8f7e55d7009',
    vendor: { _id: '665f4c7b89c0a8f7e55d2001', name: 'Adeola Martins', businessName: 'TechNation Events', email: 'adeola@technation.ng' },
    type: 'debit',
    category: 'fee',
    amount: 2,
    currency: 'NGN',
    balanceBefore: 500,
    balanceAfter: 498,
    status: 'completed',
    reference: 'VND-M1A20K-77YZ9P',
    description: 'Reminder email for booking EVT-000245',
    metadata: { bookingReference: 'EVT-000245', serviceType: 'reminder_email' },
    processedAt: '2026-08-16T09:12:00.000Z',
    createdAt: '2026-08-16T09:12:00.000Z',
    updatedAt: '2026-08-16T09:12:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d7003',
    wallet: '665f4c7b89c0a8f7e55d7010',
    vendor: { _id: '665f4c7b89c0a8f7e55d2002', name: 'Chioma Eze', businessName: 'Chow & Co', email: 'chioma@chowco.ng' },
    type: 'debit',
    category: 'withdrawal',
    amount: 80000,
    currency: 'NGN',
    balanceBefore: 180000,
    balanceAfter: 100000,
    status: 'pending',
    reference: 'VND-M1B72K-44QAA',
    description: 'Withdrawal request to GTBank ···3492',
    processedAt: '2026-08-15T11:30:00.000Z',
    createdAt: '2026-08-15T11:30:00.000Z',
    updatedAt: '2026-08-15T11:30:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d7004',
    wallet: '665f4c7b89c0a8f7e55d7011',
    vendor: { _id: '665f4c7b89c0a8f7e55d2005', name: 'Sara Yusuf', businessName: 'Sara&apos;s Play Co', email: 'sara@playco.ng' },
    type: 'credit',
    category: 'funding',
    amount: 50000,
    currency: 'NGN',
    balanceBefore: 25000,
    balanceAfter: 75000,
    status: 'completed',
    reference: 'VND-M1C31K-11TRE',
    description: 'Wallet funding via Paystack',
    processedAt: '2026-08-14T13:05:00.000Z',
    createdAt: '2026-08-14T13:05:00.000Z',
    updatedAt: '2026-08-14T13:05:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d7005',
    wallet: '665f4c7b89c0a8f7e55d7012',
    vendor: { _id: '665f4c7b89c0a8f7e55d2003', name: 'Tunde Bakare', businessName: 'Tunde Productions', email: 'tunde@tundeprod.ng' },
    type: 'credit',
    category: 'bonus',
    amount: 10000,
    currency: 'NGN',
    balanceBefore: 0,
    balanceAfter: 10000,
    status: 'completed',
    reference: 'VND-M1D12K-00BON',
    description: 'Welcome bonus',
    processedAt: '2026-08-15T08:00:00.000Z',
    createdAt: '2026-08-15T08:00:00.000Z',
    updatedAt: '2026-08-15T08:00:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d7006',
    wallet: '665f4c7b89c0a8f7e55d7013',
    vendor: { _id: '665f4c7b89c0a8f7e55d2004', name: 'Amaka Obi', businessName: 'StyleHaus', email: 'amaka@stylehaus.ng' },
    type: 'debit',
    category: 'refund',
    amount: 35000,
    currency: 'NGN',
    balanceBefore: 95000,
    balanceAfter: 60000,
    status: 'completed',
    reference: 'VND-M1E90K-03REF',
    description: 'Refund for cancelled booking EVT-001788',
    metadata: { bookingReference: 'EVT-001788' },
    processedAt: '2026-08-13T10:20:00.000Z',
    createdAt: '2026-08-13T10:20:00.000Z',
    updatedAt: '2026-08-13T10:20:00.000Z',
  },
]

export const previewSettlementWallet: SettlementWallet = {
  _id: '665f4c7b89c0a8f7e55d4001',
  balance: 125000,
  totalCollected: 125000,
  totalDisbursed: 0,
  currency: 'NGN',
  lastCreditAt: '2026-08-17T06:00:00.000Z',
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-17T06:00:00.000Z',
}

export const previewSettlementStats: SettlementStats = {
  totalTransactions: 450,
  lastWeekCollected: 15000,
  lastMonthCollected: 85000,
  collectedByService: [
    { serviceType: 'ticket_sale', total: 100000, count: 200 },
    { serviceType: 'reminder_email', total: 25000, count: 250 },
  ],
}

export const previewSettlementTransactions: SettlementTransaction[] = [
  {
    _id: '665f4c7b89c0a8f7e55d8001',
    vendorTransactionRef: 'VND-M1A20K-8F3B2Q',
    vendorId: { _id: '665f4c7b89c0a8f7e55d2001', name: 'Adeola Martins', businessName: 'TechNation Events', email: 'adeola@technation.ng' },
    serviceType: 'ticket_sale',
    amount: 7650,
    currency: 'NGN',
    feeConfigSnapshot: { feeType: 'percentage', feeValue: 5, minFee: 50, maxFee: 5000, baseAmount: 153000 },
    description: 'Platform fee — Booking payment – EVT-000245',
    metadata: { bookingReference: 'EVT-000245', overrideApplied: false },
    reference: 'SETL-M1A20K-11ZZZ',
    createdAt: '2026-08-16T18:45:00.000Z',
    updatedAt: '2026-08-16T18:45:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d8002',
    vendorTransactionRef: 'VND-M1A20K-77YZ9P',
    vendorId: { _id: '665f4c7b89c0a8f7e55d2001', name: 'Adeola Martins', businessName: 'TechNation Events', email: 'adeola@technation.ng' },
    serviceType: 'reminder_email',
    amount: 2,
    currency: 'NGN',
    feeConfigSnapshot: { feeType: 'fixed', feeValue: 2, baseAmount: 2 },
    description: 'Platform fee — Reminder email for booking EVT-000245',
    metadata: { bookingReference: 'EVT-000245', overrideApplied: false },
    reference: 'SETL-M1A20K-22YYY',
    createdAt: '2026-08-16T09:12:00.000Z',
    updatedAt: '2026-08-16T09:12:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d8003',
    vendorTransactionRef: 'VND-M1B72K-31XYZ',
    vendorId: { _id: '665f4c7b89c0a8f7e55d2002', name: 'Chioma Eze', businessName: 'Chow & Co', email: 'chioma@chowco.ng' },
    serviceType: 'ticket_sale',
    amount: 12250,
    currency: 'NGN',
    feeConfigSnapshot: { feeType: 'percentage', feeValue: 5, minFee: 50, maxFee: 5000, baseAmount: 245000 },
    description: 'Platform fee — Booking payment – EVT-000310',
    metadata: { bookingReference: 'EVT-000310', overrideApplied: false },
    reference: 'SETL-M1B72K-33WWW',
    createdAt: '2026-08-15T19:10:00.000Z',
    updatedAt: '2026-08-15T19:10:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d8004',
    vendorTransactionRef: 'VND-M1B72K-44QAA',
    vendorId: { _id: '665f4c7b89c0a8f7e55d2002', name: 'Chioma Eze', businessName: 'Chow & Co', email: 'chioma@chowco.ng' },
    serviceType: 'withdrawal',
    amount: 800,
    currency: 'NGN',
    feeConfigSnapshot: { feeType: 'percentage', feeValue: 1, minFee: 100, maxFee: 5000, baseAmount: 80000 },
    description: 'Platform fee — Withdrawal request',
    metadata: { overrideApplied: false },
    reference: 'SETL-M1B72K-44VVV',
    createdAt: '2026-08-15T11:30:00.000Z',
    updatedAt: '2026-08-15T11:30:00.000Z',
  },
]

export const previewFeeConfigs: FeeConfig[] = [
  {
    _id: '665f4c7b89c0a8f7e55d9001',
    serviceType: 'ticket_sale',
    feeType: 'percentage',
    feeValue: 5,
    minFee: 50,
    maxFee: 5000,
    currency: 'NGN',
    isActive: true,
    description: '5% platform fee on ticket sales',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d9002',
    serviceType: 'reminder_email',
    feeType: 'fixed',
    feeValue: 2,
    currency: 'NGN',
    isActive: true,
    description: '₦2 per reminder email sent by vendor',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d9003',
    serviceType: 'withdrawal',
    feeType: 'percentage',
    feeValue: 1,
    minFee: 100,
    maxFee: 5000,
    currency: 'NGN',
    isActive: true,
    description: '1% platform cut on vendor withdrawals',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d9004',
    serviceType: 'bulk_sms',
    feeType: 'fixed',
    feeValue: 5,
    currency: 'NGN',
    isActive: false,
    description: '₦5 per bulk SMS (paused)',
    createdAt: '2026-08-02T00:00:00.000Z',
    updatedAt: '2026-08-10T00:00:00.000Z',
  },
]

export const previewOperationRequests: OperationRequest[] = [
  {
    _id: '665f4c7b89c0a8f7e55da001',
    type: 'storefront_publish',
    status: 'pending',
    requesterId: '665f4c7b89c0a8f7e55d8001',
    requesterRole: 'vendor',
    targetId: '665f4c7b89c0a8f7e55dc001',
    targetType: 'Storefront',
    payload: {
      storefrontId: '665f4c7b89c0a8f7e55dc001',
      name: 'Lagos Tech Summit Store',
      slug: 'lagos-tech-summit-store',
    },
    createdAt: '2026-10-22T09:15:00.000Z',
    updatedAt: '2026-10-22T09:15:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55da002',
    type: 'storefront_publish',
    status: 'pending',
    requesterId: '665f4c7b89c0a8f7e55d8002',
    requesterRole: 'vendor',
    targetId: '665f4c7b89c0a8f7e55dc002',
    targetType: 'Storefront',
    payload: {
      storefrontId: '665f4c7b89c0a8f7e55dc002',
      name: 'Gift Wrapped',
      slug: 'gift-wrapped',
    },
    createdAt: '2026-10-23T14:40:00.000Z',
    updatedAt: '2026-10-23T14:40:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55da003',
    type: 'storefront_publish',
    status: 'approved',
    requesterId: '665f4c7b89c0a8f7e55d8003',
    requesterRole: 'vendor',
    targetId: '665f4c7b89c0a8f7e55dc003',
    targetType: 'Storefront',
    payload: {
      storefrontId: '665f4c7b89c0a8f7e55dc003',
      name: 'Luxury Hampers',
      slug: 'luxury-hampers',
    },
    reviewedBy: '665f4c7b89c0a8f7e55d1001',
    reviewedAt: '2026-10-20T11:05:00.000Z',
    reviewNote: 'Looks good. Approved for the holiday campaign.',
    createdAt: '2026-10-19T16:20:00.000Z',
    updatedAt: '2026-10-20T11:05:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55da004',
    type: 'storefront_publish',
    status: 'rejected',
    requesterId: '665f4c7b89c0a8f7e55d8004',
    requesterRole: 'vendor',
    targetId: '665f4c7b89c0a8f7e55dc004',
    targetType: 'Storefront',
    payload: {
      storefrontId: '665f4c7b89c0a8f7e55dc004',
      name: 'Test Store',
      slug: 'test-store',
    },
    reviewedBy: '665f4c7b89c0a8f7e55d1001',
    reviewedAt: '2026-10-18T08:30:00.000Z',
    reviewNote: 'Add a banner and at least three products before resubmitting.',
    createdAt: '2026-10-17T12:00:00.000Z',
    updatedAt: '2026-10-18T08:30:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55da005',
    type: 'storefront_publish',
    status: 'cancelled',
    requesterId: '665f4c7b89c0a8f7e55d8005',
    requesterRole: 'vendor',
    targetId: '665f4c7b89c0a8f7e55dc005',
    targetType: 'Storefront',
    payload: {
      storefrontId: '665f4c7b89c0a8f7e55dc005',
      name: 'Draft Gifts',
      slug: 'draft-gifts',
    },
    createdAt: '2026-10-16T10:10:00.000Z',
    updatedAt: '2026-10-16T10:25:00.000Z',
  },
]

export const previewCategories: Category[] = [
  {
    _id: '665f4c7b89c0a8f7e55d9001',
    name: 'Music',
    type: 'event',
    createdBy: previewAdminUser._id,
    createdAt: '2026-11-01T08:30:00.000Z',
    updatedAt: '2026-11-01T08:30:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d9002',
    name: 'Food',
    type: 'event',
    createdBy: previewAdminUser._id,
    createdAt: '2026-11-01T08:31:00.000Z',
    updatedAt: '2026-11-01T08:31:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d9003',
    name: 'Apparel',
    type: 'product',
    createdBy: previewAdminUser._id,
    createdAt: '2026-11-01T08:32:00.000Z',
    updatedAt: '2026-11-01T08:32:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55d9004',
    name: 'Gift Sets',
    type: 'product',
    createdBy: previewAdminUser._id,
    createdAt: '2026-11-01T08:33:00.000Z',
    updatedAt: '2026-11-01T08:33:00.000Z',
  },
]

export function previewList<T>(items: T[]) {
  return { items, pagination: { page: 1, limit: 20, total: items.length, pages: 1 } }
}

function previewOrderPrefill(order: AdminOrderListItem): LogisticsPrefill {
  const address = order.deliveryAddress
  const dropoffAddress = [address?.line1, address?.line2, address?.city]
    .filter(Boolean)
    .join(', ')

  return {
    provider: 'fez',
    pickup:
      order.fulfilledBy === 'platform'
        ? {
            state: 'Lagos',
            address: '85Gifts Warehouse, Ikeja',
            name: '85Gifts',
            phone: '08099990000',
          }
        : {
            state: '',
            address: '12 Vendor Street, Ikeja',
            name: order.storefrontName || 'Vendor',
            phone: '08011112222',
          },
    dropoff: {
      state: address?.state ?? '',
      address: dropoffAddress,
      name: order.customer.name,
      phone: order.customer.phone ?? '',
      email: order.customer.email,
      city: address?.city,
    },
    weightKg: 1,
    declaredValue: order.subtotal,
    itemDescription: order.items
      .map((item) => `${item.quantity}x ${item.name}`)
      .join(', '),
    fragile: false,
  }
}

export const previewAdminOrders: AdminOrderListItem[] = [
  {
    _id: '665f4c7b89c0a8f7e55db001',
    orderReference: 'ORD-10421',
    storefrontId: '665f4c7b89c0a8f7e55dc001',
    storefrontSlug: 'acme-gifts',
    storefrontName: 'Acme Gifts',
    vendorId: '665f4c7b89c0a8f7e55d8001',
    customer: {
      name: 'Jane Doe',
      email: 'jane@example.com',
    },
    deliveryAddress: {
      line1: '14 Allen Avenue',
      city: 'Ikeja',
      state: 'Lagos',
      country: 'Nigeria',
    },
    items: [
      {
        productId: '665f4c7b89c0a8f7e55de001',
        name: 'T-Shirt',
        quantity: 2,
        unitPrice: 5000,
        totalPrice: 10000,
      },
      {
        productId: '665f4c7b89c0a8f7e55de002',
        name: 'Mug',
        quantity: 1,
        unitPrice: 5000,
        totalPrice: 5000,
      },
    ],
    subtotal: 15000,
    totalAmount: 15000,
    paymentStatus: 'paid',
    fulfillmentStatus: 'pending',
    fulfilledBy: 'vendor',
    checkoutReference: 'CHK-LZ8K2M-9Q1WXA',
    needsLogistics: true,
    canDispatch: true,
    paidAt: '2026-12-11T09:15:00.000Z',
    createdAt: '2026-12-11T09:10:00.000Z',
    updatedAt: '2026-12-11T09:15:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55db005',
    orderReference: 'ORD-10422',
    checkoutReference: 'CHK-LZ8K2M-9Q1WXA',
    storefrontId: '665f4c7b89c0a8f7e55dc001',
    storefrontSlug: 'acme-gifts',
    storefrontName: 'Acme Gifts',
    vendorId: '665f4c7b89c0a8f7e55d8001',
    customer: {
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '08030000000',
    },
    deliveryAddress: {
      line1: '14 Allen Avenue',
      city: 'Ikeja',
      state: 'Lagos',
      country: 'Nigeria',
    },
    items: [
      {
        productId: 'cotton-tee-a1b2c3',
        name: 'Cotton tee',
        quantity: 2,
        unitPrice: 8000,
        totalPrice: 16000,
      },
    ],
    subtotal: 16000,
    totalAmount: 16000,
    paymentStatus: 'paid',
    fulfillmentStatus: 'pending',
    fulfilledBy: 'platform',
    catalogEconomics: { wholesaleTotal: 10000, vendorMargin: 6000 },
    earningsCredited: false,
    needsLogistics: true,
    canDispatch: true,
    paidAt: '2026-12-11T09:15:00.000Z',
    createdAt: '2026-12-11T09:10:00.000Z',
    updatedAt: '2026-12-11T09:15:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55db002',
    orderReference: 'ORD-10418',
    storefrontId: '665f4c7b89c0a8f7e55dc002',
    storefrontSlug: 'lagos-hampers',
    storefrontName: 'Lagos Hampers',
    vendorId: '665f4c7b89c0a8f7e55d8002',
    customer: {
      name: 'Chinedu Okafor',
      email: 'chinedu@example.com',
      phone: '08033334444',
    },
    deliveryAddress: {
      line1: 'Plot 5, Central Area',
      city: 'Abuja',
      state: 'FCT',
      country: 'Nigeria',
    },
    items: [
      {
        productId: '665f4c7b89c0a8f7e55de003',
        name: 'Gift hamper',
        quantity: 1,
        unitPrice: 28000,
        totalPrice: 28000,
      },
    ],
    subtotal: 28000,
    totalAmount: 28000,
    paymentStatus: 'paid',
    fulfillmentStatus: 'pending',
    needsLogistics: true,
    canDispatch: true,
    latestShipment: {
      _id: '665f4c7b89c0a8f7e55df001',
      status: 'failed',
      attemptNumber: 1,
      lastError: 'Fez authentication failed',
    },
    paidAt: '2026-12-10T16:40:00.000Z',
    createdAt: '2026-12-10T16:32:00.000Z',
    updatedAt: '2026-12-10T17:05:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55db003',
    orderReference: 'ORD-10390',
    storefrontId: '665f4c7b89c0a8f7e55dc001',
    storefrontSlug: 'acme-gifts',
    storefrontName: 'Acme Gifts',
    vendorId: '665f4c7b89c0a8f7e55d8001',
    customer: {
      name: 'Adaeze Nwosu',
      email: 'adaeze@example.com',
      phone: '08055556666',
    },
    deliveryAddress: {
      line1: '8 Admiralty Way',
      city: 'Lekki',
      state: 'Lagos',
      country: 'Nigeria',
    },
    items: [
      {
        productId: '665f4c7b89c0a8f7e55de004',
        name: 'Scented candle',
        quantity: 3,
        unitPrice: 4000,
        totalPrice: 12000,
      },
    ],
    subtotal: 12000,
    totalAmount: 12000,
    paymentStatus: 'paid',
    fulfillmentStatus: 'processing',
    activeShipmentId: '665f4c7b89c0a8f7e55df002',
    needsLogistics: false,
    canDispatch: false,
    latestShipment: {
      _id: '665f4c7b89c0a8f7e55df002',
      status: 'created',
      externalId: 'ASAC27012319',
      attemptNumber: 1,
      dispatchedAt: '2026-12-09T11:20:00.000Z',
    },
    paidAt: '2026-12-09T11:02:00.000Z',
    createdAt: '2026-12-09T10:55:00.000Z',
    updatedAt: '2026-12-09T11:20:00.000Z',
  },
  {
    _id: '665f4c7b89c0a8f7e55db004',
    orderReference: 'ORD-10430',
    storefrontId: '665f4c7b89c0a8f7e55dc003',
    storefrontSlug: 'abuja-blooms',
    storefrontName: 'Abuja Blooms',
    vendorId: '665f4c7b89c0a8f7e55d8003',
    customer: {
      name: 'Tunde Bakare',
      email: 'tunde@example.com',
      phone: '08077778888',
    },
    deliveryAddress: {
      line1: '22 Gana Street',
      city: 'Maitama',
      state: 'FCT',
      country: 'Nigeria',
    },
    items: [
      {
        productId: '665f4c7b89c0a8f7e55de005',
        name: 'Rose bouquet',
        quantity: 1,
        unitPrice: 18000,
        totalPrice: 18000,
      },
    ],
    subtotal: 18000,
    totalAmount: 18000,
    paymentStatus: 'pending',
    fulfillmentStatus: 'pending',
    needsLogistics: false,
    canDispatch: false,
    createdAt: '2026-12-11T12:00:00.000Z',
    updatedAt: '2026-12-11T12:00:00.000Z',
  },
]

export function previewOrderDetail(orderId: string): AdminOrderDetail {
  const order = previewAdminOrders.find((item) => item._id === orderId)
  if (!order) throw new Error('Order not found')
  return {
    order,
    logisticsPrefill: previewOrderPrefill(order),
    latestShipment: order.latestShipment ?? null,
    needsLogistics: order.needsLogistics,
    canDispatch: order.canDispatch,
  }
}

export function previewDispatchOrder(
  orderId: string,
  body: DispatchLogisticsBody
): DispatchLogisticsResult {
  const order = previewAdminOrders.find((item) => item._id === orderId)
  if (!order) throw new Error('Order not found')

  if (order.paymentStatus !== 'paid') {
    const error: Error & { status?: number } = new Error('Order is not paid')
    error.status = 400
    throw error
  }

  if (!order.canDispatch) {
    const error: Error & { status?: number } = new Error(
      'This order already has an active Fez shipment'
    )
    error.status = 409
    throw error
  }

  const now = new Date().toISOString()
  const attemptNumber = (order.latestShipment?.attemptNumber ?? 0) + 1
  const shipmentId = `preview-ship-${Date.now()}`
  const externalId = `ASAC${String(Date.now()).slice(-8)}`

  order.fulfillmentStatus = 'processing'
  order.activeShipmentId = shipmentId
  order.needsLogistics = false
  order.canDispatch = false
  order.updatedAt = now
  order.latestShipment = {
    _id: shipmentId,
    status: 'created',
    externalId,
    attemptNumber,
    dispatchedAt: now,
  }

  return {
    message: 'Logistics dispatched successfully',
    order: {
      _id: order._id,
      orderReference: order.orderReference,
      fulfillmentStatus: 'processing',
      activeShipmentId: shipmentId,
    },
    shipment: {
      _id: shipmentId,
      orderId: order._id,
      orderReference: order.orderReference,
      vendorId: order.vendorId,
      provider: 'fez',
      status: 'created',
      externalId,
      uniqueId:
        attemptNumber > 1
          ? `${order.orderReference}-${attemptNumber}`
          : order.orderReference,
      attemptNumber,
      subsidized: true,
      dispatchedAt: now,
      pickup: body.pickup,
      dropoff: body.dropoff,
      weightKg: body.weightKg,
      declaredValue: body.declaredValue,
      itemDescription: body.itemDescription,
      additionalDetails: body.additionalDetails,
      fragile: body.fragile ?? false,
      createdAt: now,
      updatedAt: now,
    },
  }
}

export function previewTrackOrder(orderId: string): LogisticsTrack {
  const order = previewAdminOrders.find((item) => item._id === orderId)
  const shipment = order?.latestShipment
  if (
    !order ||
    shipment?.status !== 'created' ||
    !shipment.externalId
  ) {
    const error: Error & { status?: number } = new Error(
      'This order does not have a Fez shipment to track'
    )
    error.status = 400
    throw error
  }

  shipment.canonicalStatus = 'in_transit'
  if (
    order.fulfilledBy === 'platform' &&
    order.fulfillmentStatus !== 'delivered' &&
    order.fulfillmentStatus !== 'cancelled'
  ) {
    order.fulfillmentStatus = 'shipped'
  }
  const pickedUp = shipment.dispatchedAt ?? order.paidAt ?? order.createdAt
  const pickedUpMs = Date.parse(pickedUp)
  const dispatchedAt = Number.isNaN(pickedUpMs)
    ? pickedUp
    : new Date(pickedUpMs + 60_000).toISOString()

  return {
    shipmentId: shipment._id,
    orderReference: order.orderReference,
    provider: 'fez',
    externalId: shipment.externalId,
    status: 'in_transit',
    providerStatus: 'Dispatched',
    history: [
      {
        status: 'Dispatched',
        at: dispatchedAt,
        description:
          'Your package is on its way to the delivery address and is en route to the customer',
      },
      {
        status: 'Picked-Up',
        at: pickedUp,
        description:
          'Our rider has picked-up your item and is heading back to the office',
      },
    ],
    order: {
      orderNo: shipment.externalId,
      recipientName: order.customer.name,
      recipientAddress: [
        order.deliveryAddress?.line1,
        order.deliveryAddress?.city,
      ]
        .filter(Boolean)
        .join(', '),
      recipientState: order.deliveryAddress?.state,
      senderName:
        order.fulfilledBy === 'platform' ? '85Gifts' : order.storefrontName,
      senderAddress:
        order.fulfilledBy === 'platform'
          ? '85Gifts Warehouse, Ikeja'
          : '12 Vendor Street, Ikeja',
      createdAt: pickedUp,
      timezone: 'Africa/Lagos',
      proofOfDelivery: null,
    },
    ...(order.fulfilledBy === 'platform'
      ? { fulfillmentStatus: order.fulfillmentStatus }
      : {}),
  }
}

const FULFILLMENT_RANK: Record<string, number> = {
  pending: 0,
  processing: 1,
  shipped: 2,
  delivered: 3,
}

export function previewUpdateFulfillment(
  orderId: string,
  fulfillmentStatus: 'processing' | 'shipped' | 'delivered' | 'cancelled'
): AdminOrderListItem {
  const order = previewAdminOrders.find((item) => item._id === orderId)
  if (!order) throw new Error('Order not found')
  if (order.fulfilledBy !== 'platform' || order.paymentStatus !== 'paid') {
    const error: Error & { status?: number } = new Error(
      'Only a paid platform order can be updated here'
    )
    error.status = 400
    throw error
  }
  if (order.fulfillmentStatus === 'cancelled') {
    const error: Error & { status?: number } = new Error(
      'This order is already cancelled'
    )
    error.status = 400
    throw error
  }
  if (
    order.fulfillmentStatus === 'delivered' &&
    fulfillmentStatus !== 'delivered'
  ) {
    const error: Error & { status?: number } = new Error(
      'Delivered orders cannot move backwards'
    )
    error.status = 400
    throw error
  }
  if (
    fulfillmentStatus !== 'cancelled' &&
    fulfillmentStatus !== 'delivered' &&
    (FULFILLMENT_RANK[fulfillmentStatus] ?? 0) <
      (FULFILLMENT_RANK[order.fulfillmentStatus] ?? 0)
  ) {
    const error: Error & { status?: number } = new Error(
      'Fulfillment status cannot move backwards'
    )
    error.status = 400
    throw error
  }

  if (fulfillmentStatus === 'delivered') {
    order.fulfillmentStatus = 'delivered'
    order.earningsCredited = true
    order.earnings = {
      grossAmount: order.catalogEconomics?.vendorMargin,
      netCredited: order.catalogEconomics?.vendorMargin,
    }
  } else {
    order.fulfillmentStatus = fulfillmentStatus
  }
  order.updatedAt = new Date().toISOString()
  return order
}