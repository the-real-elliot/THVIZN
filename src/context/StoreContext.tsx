import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buildInitialSeedDatabase, DB_STORAGE_KEY, loadDatabaseState, saveDatabaseState } from '../db/storeDatabase';
import type {
  AdminUserProfile,
  CategoryRecord,
  CollectionRecord,
  CouponRecord,
  CustomerRecord,
  HomepageCMSContent,
  InventoryTransaction,
  OrderAddress,
  OrderRecord,
  OrderStatus,
  PaymentRecord,
  ProductVariant,
  ReturnStatus,
  ShipmentRecord,
  ShipmentStatus,
  StoreDatabaseState,
  StoreProductRecord,
  StoreSettingsRecord,
  SupportTicketRecord,
  TicketCategory,
  TicketPriority,
} from '../db/types';
import type { CartItem, Product, SizeOption } from '../types/store';
import {
  generateDemoAwb,
  generateDemoRazorpayTxId,
  isValidOrderTransition,
} from '../services/productionArchitecture';

export interface CouponValidationResult {
  valid: boolean;
  message: string;
  coupon?: CouponRecord;
  discountAmount: number;
  grantsFreeShipping: boolean;
}

export interface PlaceOrderPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: OrderAddress;
  items: CartItem[];
  couponCode: string | null;
  paymentMethod: PaymentRecord['method'];
  simulateOutcome?: 'Paid' | 'Pending' | 'Failed';
}

interface StoreContextValue {
  db: StoreDatabaseState;
  publishedProducts: Product[];
  getVariantStock: (productId: string, colorName: string, size: SizeOption) => number;
  getVariantByCombo: (productId: string, colorName: string, size: SizeOption) => ProductVariant | undefined;
  validateCoupon: (
    code: string,
    subtotal: number,
    items: CartItem[],
    customerEmail?: string
  ) => CouponValidationResult;
  placeStorefrontOrder: (
    payload: PlaceOrderPayload
  ) => { ok: true; order: OrderRecord; payment: PaymentRecord } | { ok: false; error: string };
  addNewsletterSubscriber: (email: string) => { ok: boolean; message: string };
  toggleNewsletterSubscriber: (id: string) => void;
  deleteNewsletterSubscriber: (id: string) => void;
  createSupportTicket: (input: {
    customerName: string;
    customerEmail: string;
    orderId?: string;
    subject: string;
    category: TicketCategory;
    message: string;
  }) => SupportTicketRecord;
  replySupportTicket: (
    ticketId: string,
    body: string,
    senderType: 'admin' | 'internal_note',
    senderName?: string
  ) => void;
  updateSupportTicketMeta: (
    ticketId: string,
    patch: Partial<Pick<SupportTicketRecord, 'status' | 'priority' | 'orderId'>>
  ) => void;
  // Product & Variant CRUD
  saveProduct: (
    product: Omit<StoreProductRecord, 'createdAt' | 'updatedAt' | 'inStock' | 'lowStock'>,
    variantOverrides?: Partial<Record<string, { sku?: string; stock?: number; lowStockThreshold?: number }>>,
    isEdit?: boolean
  ) => StoreProductRecord;
  deleteProduct: (productId: string) => void;
  duplicateProduct: (productId: string) => StoreProductRecord | null;
  toggleProductPublish: (productId: string) => void;
  // Categories & Collections
  saveCategory: (cat: CategoryRecord) => void;
  deleteCategory: (id: string) => void;
  saveCollection: (col: CollectionRecord) => void;
  deleteCollection: (id: string) => void;
  // Inventory
  adjustVariantStock: (
    variantId: string,
    delta: number,
    reason: InventoryTransaction['reason'],
    referenceId?: string,
    actor?: string
  ) => { ok: boolean; error?: string };
  updateVariantMeta: (variantId: string, patch: { sku?: string; lowStockThreshold?: number }) => void;
  // Orders
  updateOrderStatus: (
    orderId: string,
    nextStatus: OrderStatus,
    note?: string
  ) => { ok: boolean; error?: string };
  // Razorpay Demo Payments & Refunds
  simulatePaymentStatus: (paymentId: string, status: 'Paid' | 'Failed' | 'Pending') => void;
  processDemoRefund: (
    paymentId: string,
    amount: number,
    reason: string,
    returnId?: string
  ) => { ok: boolean; error?: string };
  // Shiprocket Demo Shipments
  createDemoShipment: (
    orderId: string,
    courier: string
  ) => { ok: true; shipment: ShipmentRecord } | { ok: false; error: string };
  updateDemoShipmentStatus: (
    shipmentId: string,
    status: ShipmentStatus,
    location: string,
    description: string
  ) => void;
  // Coupons
  saveCoupon: (coupon: CouponRecord) => void;
  deleteCoupon: (id: string) => void;
  toggleCouponActive: (id: string) => void;
  // Customers
  updateCustomerStatus: (customerId: string, status: CustomerRecord['status']) => void;
  updateCustomerNotes: (customerId: string, notes: string) => void;
  // Returns
  updateReturnStatus: (returnId: string, status: ReturnStatus) => void;
  // CMS & Settings & Profile
  updateCMS: (cms: HomepageCMSContent) => void;
  updateSettings: (settings: StoreSettingsRecord) => void;
  updateAdminProfile: (profile: AdminUserProfile) => void;
  // Empty State / Demo Seed controls
  clearTransactionalData: () => void;
  resetDemoDatabase: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function syncProductFlags(
  products: StoreProductRecord[],
  variants: ProductVariant[]
): StoreProductRecord[] {
  return products.map((p) => {
    const pv = variants.filter((v) => v.productId === p.id);
    const total = pv.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
    const low = pv.some((v) => v.stock > 0 && v.stock <= v.lowStockThreshold);
    return {
      ...p,
      inStock: total > 0,
      lowStock: low,
    };
  });
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<StoreDatabaseState>(() => loadDatabaseState());

  const commit = useCallback((updater: (prev: StoreDatabaseState) => StoreDatabaseState) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabaseState(next);
      return next;
    });
  }, []);

  // Cross-tab persistence synchronization
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === DB_STORAGE_KEY && e.newValue) {
        try {
          setDb(JSON.parse(e.newValue) as StoreDatabaseState);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const publishedProducts: Product[] = useMemo(() => {
    return db.products
      .filter((p) => p.status === 'published')
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        shortTag: p.shortTag,
        description: p.description,
        price: p.price,
        originalPrice: p.originalPrice,
        category: p.category,
        collections: p.collections,
        sizes: p.sizes,
        colors: p.colors,
        inStock: p.inStock,
        lowStock: p.lowStock,
        isNewArrival: p.isNewArrival,
        isBestseller: p.isBestseller,
        popularityScore: p.popularityScore,
        releasedAt: p.releasedAt,
        specs: p.specs,
      }));
  }, [db.products]);

  const getVariantByCombo = useCallback(
    (productId: string, colorName: string, size: SizeOption) => {
      return db.variants.find(
        (v) => v.productId === productId && v.colorName === colorName && v.size === size
      );
    },
    [db.variants]
  );

  const getVariantStock = useCallback(
    (productId: string, colorName: string, size: SizeOption) => {
      const variant = getVariantByCombo(productId, colorName, size);
      return variant ? Math.max(0, variant.stock - variant.reservedStock) : 0;
    },
    [getVariantByCombo]
  );

  const validateCoupon = useCallback(
    (
      rawCode: string,
      subtotal: number,
      items: CartItem[],
      customerEmail?: string
    ): CouponValidationResult => {
      const clean = rawCode.trim().toUpperCase();
      if (!clean) return { valid: false, message: 'Enter a promo code.', discountAmount: 0, grantsFreeShipping: false };

      const coupon = db.coupons.find((c) => c.code.toUpperCase() === clean);
      if (!coupon) {
        return {
          valid: false,
          message: 'Coupon code not found. Try WELCOME10, THVIZN200, FREESHIP, or DROP15.',
          discountAmount: 0,
          grantsFreeShipping: false,
        };
      }
      if (!coupon.active) {
        return { valid: false, message: 'This coupon is currently inactive.', discountAmount: 0, grantsFreeShipping: false };
      }

      const today = new Date().toISOString().slice(0, 10);
      if (coupon.startDate && today < coupon.startDate) {
        return { valid: false, message: `Coupon starts on ${coupon.startDate}.`, discountAmount: 0, grantsFreeShipping: false };
      }
      if (coupon.expiryDate && today > coupon.expiryDate) {
        return { valid: false, message: 'This coupon has expired.', discountAmount: 0, grantsFreeShipping: false };
      }
      if (coupon.totalUsageLimit > 0 && coupon.usedCount >= coupon.totalUsageLimit) {
        return { valid: false, message: 'Coupon total redemption limit reached.', discountAmount: 0, grantsFreeShipping: false };
      }
      if (subtotal < coupon.minOrderAmount) {
        return {
          valid: false,
          message: `Minimum order value of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required.`,
          discountAmount: 0,
          grantsFreeShipping: false,
        };
      }

      if (customerEmail && coupon.perCustomerLimit > 0) {
        const cust = db.customers.find((c) => c.email.toLowerCase() === customerEmail.trim().toLowerCase());
        if (cust) {
          const usedByCust = db.couponRedemptions.filter(
            (r) => r.couponId === coupon.id && r.customerId === cust.id
          ).length;
          if (usedByCust >= coupon.perCustomerLimit) {
            return {
              valid: false,
              message: 'Per-customer redemption limit reached for this code.',
              discountAmount: 0,
              grantsFreeShipping: false,
            };
          }
        }
      }

      // Scope check (applicableCategories / applicableProductIds)
      let eligibleSubtotal = subtotal;
      if (coupon.applicableCategories.length > 0 || coupon.applicableProductIds.length > 0) {
        const matchingItems = items.filter((it) => {
          const prod = db.products.find((p) => p.id === it.productId);
          if (!prod) return false;
          const catOk =
            coupon.applicableCategories.length === 0 ||
            coupon.applicableCategories.includes(prod.category);
          const prodOk =
            coupon.applicableProductIds.length === 0 ||
            coupon.applicableProductIds.includes(prod.id);
          return catOk && prodOk;
        });
        eligibleSubtotal = matchingItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
        if (eligibleSubtotal <= 0) {
          return {
            valid: false,
            message: 'Coupon does not apply to items currently in your bag.',
            discountAmount: 0,
            grantsFreeShipping: false,
          };
        }
      }

      if (coupon.discountType === 'free_shipping') {
        return {
          valid: true,
          message: `Applied ${coupon.code}: Free express shipping.`,
          coupon,
          discountAmount: 0,
          grantsFreeShipping: true,
        };
      }

      let discount =
        coupon.discountType === 'percentage'
          ? Math.round((eligibleSubtotal * coupon.discountValue) / 100)
          : Math.min(eligibleSubtotal, coupon.discountValue);

      if (coupon.maxDiscountAmount && coupon.maxDiscountAmount > 0) {
        discount = Math.min(discount, coupon.maxDiscountAmount);
      }

      return {
        valid: true,
        message: `Applied ${coupon.code}: Saved ₹${discount.toLocaleString('en-IN')}.`,
        coupon,
        discountAmount: discount,
        grantsFreeShipping: false,
      };
    },
    [db.coupons, db.customers, db.couponRedemptions, db.products]
  );

  const placeStorefrontOrder = useCallback(
    (
      payload: PlaceOrderPayload
    ): { ok: true; order: OrderRecord; payment: PaymentRecord } | { ok: false; error: string } => {
      if (payload.items.length === 0) {
        return { ok: false, error: 'Shopping bag is empty.' };
      }

      // Validate stock across all variants before mutating (prevent overselling)
      for (const item of payload.items) {
        const variant = db.variants.find(
          (v) =>
            v.productId === item.productId &&
            v.colorName === item.colorName &&
            v.size === item.size
        );
        if (!variant) {
          return { ok: false, error: `Variant unavailable for ${item.name}.` };
        }
        if (variant.stock < item.quantity) {
          return {
            ok: false,
            error: `Insufficient stock for ${item.name} (${item.colorName} / ${item.size}). Only ${variant.stock} remaining.`,
          };
        }
      }

      const subtotal = payload.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      let discountAmount = 0;
      let grantsFreeShipping = false;
      let validCoupon: CouponRecord | undefined;

      if (payload.couponCode) {
        const cpnCheck = validateCoupon(
          payload.couponCode,
          subtotal,
          payload.items,
          payload.customerEmail
        );
        if (!cpnCheck.valid) {
          return { ok: false, error: cpnCheck.message };
        }
        discountAmount = cpnCheck.discountAmount;
        grantsFreeShipping = cpnCheck.grantsFreeShipping;
        validCoupon = cpnCheck.coupon;
      }

      const afterDiscount = Math.max(0, subtotal - discountAmount);
      const shippingFee =
        grantsFreeShipping || afterDiscount >= db.settings.freeShippingThreshold
          ? 0
          : db.settings.standardShippingFee;
      const totalAmount = afterDiscount + shippingFee;
      const now = new Date().toISOString();
      const orderNum = 1047 + db.orders.length;
      const orderId = `THV-${orderNum}`;

      const outcome = payload.simulateOutcome ?? 'Paid';
      const initialOrderStatus: OrderStatus =
        outcome === 'Paid' ? 'Confirmed' : outcome === 'Failed' ? 'Cancelled' : 'Pending';

      let createdOrder!: OrderRecord;
      let createdPayment!: PaymentRecord;

      commit((prev) => {
        // 1. Upsert Customer
        const emailLower = payload.customerEmail.trim().toLowerCase();
        let customer = prev.customers.find((c) => c.email.toLowerCase() === emailLower);
        let nextCustomers = [...prev.customers];
        if (!customer) {
          customer = {
            id: `cust_${Date.now()}`,
            name: payload.customerName.trim(),
            email: payload.customerEmail.trim(),
            phone: payload.customerPhone.trim(),
            registeredAt: now,
            status: 'Active',
            addresses: [payload.address],
          };
          nextCustomers = [customer, ...nextCustomers];
        } else {
          const cid = customer.id;
          nextCustomers = nextCustomers.map((c) =>
            c.id === cid
              ? {
                  ...c,
                  name: payload.customerName.trim() || c.name,
                  phone: payload.customerPhone.trim() || c.phone,
                  addresses: [payload.address, ...c.addresses.filter((a) => a.line1 !== payload.address.line1)],
                }
              : c
          );
        }

        // 2. Deduct variant inventory unless payment immediately failed
        let nextVariants = [...prev.variants];
        const newInvTx: InventoryTransaction[] = [];

        const orderItems = payload.items.map((item, idx) => {
          const v = nextVariants.find(
            (vr) =>
              vr.productId === item.productId &&
              vr.colorName === item.colorName &&
              vr.size === item.size
          )!;

          if (outcome !== 'Failed') {
            const prevStock = v.stock;
            const nextStock = Math.max(0, prevStock - item.quantity);
            nextVariants = nextVariants.map((vr) =>
              vr.id === v.id ? { ...vr, stock: nextStock } : vr
            );
            newInvTx.push({
              id: `inv_${Date.now()}_${idx}`,
              productId: item.productId,
              productName: item.name,
              variantId: v.id,
              sku: v.sku,
              variantLabel: `${v.colorName} / ${v.size}`,
              delta: -item.quantity,
              previousStock: prevStock,
              newStock: nextStock,
              reason: 'order_placed',
              referenceId: orderId,
              actor: 'Storefront Checkout',
              createdAt: now,
            });
          }

          return {
            id: `oi_${Date.now()}_${idx}`,
            orderId,
            productId: item.productId,
            variantId: v.id,
            sku: v.sku,
            slug: item.slug,
            name: item.name,
            colorName: item.colorName,
            colorHex: item.colorHex,
            size: item.size,
            unitPrice: item.price,
            quantity: item.quantity,
            lineTotal: item.price * item.quantity,
            image: item.image,
          };
        });

        const nextProducts = syncProductFlags(prev.products, nextVariants);

        createdOrder = {
          id: orderId,
          customerId: customer.id,
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: customer.phone,
          shippingAddress: payload.address,
          items: orderItems,
          subtotal,
          discountAmount,
          couponCode: validCoupon ? validCoupon.code : null,
          shippingFee,
          totalAmount,
          status: initialOrderStatus,
          paymentStatus: outcome,
          shippingStatus: outcome === 'Failed' ? 'Cancelled' : 'Pending Creation',
          timeline: [
            {
              id: `tl_${Date.now()}_1`,
              status: 'Pending',
              note: 'Order placed via THVIZN Storefront',
              actor: customer.name,
              timestamp: now,
            },
            ...(outcome === 'Paid'
              ? [
                  {
                    id: `tl_${Date.now()}_2`,
                    status: 'Confirmed',
                    note: `Razorpay Demo ${payload.paymentMethod} payment verified`,
                    actor: 'Razorpay Demo',
                    timestamp: now,
                  },
                ]
              : outcome === 'Failed'
              ? [
                  {
                    id: `tl_${Date.now()}_2`,
                    status: 'Cancelled',
                    note: 'Razorpay Demo payment failed — order cancelled & inventory untouched',
                    actor: 'Razorpay Demo',
                    timestamp: now,
                  },
                ]
              : []),
          ],
          createdAt: now,
          updatedAt: now,
        };

        createdPayment = {
          id: `pay_${Date.now()}`,
          transactionId: generateDemoRazorpayTxId(),
          gatewayOrderId: `order_demo_${orderNum}`,
          provider: 'Razorpay',
          mode: 'DEMO',
          orderId,
          customerId: customer.id,
          customerName: customer.name,
          amount: totalAmount,
          method: payload.paymentMethod,
          status: outcome,
          refundStatus: 'None',
          refundedAmount: 0,
          signatureVerified: outcome === 'Paid',
          createdAt: now,
          updatedAt: now,
        };

        let nextCoupons = prev.coupons;
        let nextRedemptions = prev.couponRedemptions;
        if (validCoupon && outcome !== 'Failed') {
          nextCoupons = prev.coupons.map((c) =>
            c.id === validCoupon.id ? { ...c, usedCount: c.usedCount + 1 } : c
          );
          nextRedemptions = [
            {
              id: `cr_${Date.now()}`,
              couponId: validCoupon.id,
              couponCode: validCoupon.code,
              orderId,
              customerId: customer.id,
              discountApplied: discountAmount,
              redeemedAt: now,
            },
            ...prev.couponRedemptions,
          ];
        }

        return {
          ...prev,
          products: nextProducts,
          variants: nextVariants,
          inventoryTransactions: [...newInvTx, ...prev.inventoryTransactions],
          customers: nextCustomers,
          orders: [createdOrder, ...prev.orders],
          payments: [createdPayment, ...prev.payments],
          coupons: nextCoupons,
          couponRedemptions: nextRedemptions,
        };
      });

      return { ok: true, order: createdOrder, payment: createdPayment };
    },
    [commit, db.orders.length, db.settings.freeShippingThreshold, db.settings.standardShippingFee, db.variants, validateCoupon]
  );

  const saveProduct = useCallback(
    (
      prodInput: Omit<StoreProductRecord, 'createdAt' | 'updatedAt' | 'inStock' | 'lowStock'>,
      variantOverrides: Partial<Record<string, { sku?: string; stock?: number; lowStockThreshold?: number }>> = {},
      isEdit = false
    ): StoreProductRecord => {
      const now = new Date().toISOString();
      let savedRecord!: StoreProductRecord;

      commit((prev) => {
        const existingProd = prev.products.find((p) => p.id === prodInput.id);
        const existingVariants = prev.variants.filter((v) => v.productId === prodInput.id);

        const rebuiltVariants: ProductVariant[] = [];
        prodInput.colors.forEach((color, cIdx) => {
          const colorCode = color.name
            .replace(/[^A-Za-z]/g, '')
            .slice(0, 3)
            .toUpperCase() || 'CLR';

          prodInput.sizes.forEach((size) => {
            const sizeCode = size === 'ONE SIZE' ? 'OS' : size;
            const comboKey = `${color.name}__${size}`;
            const old = existingVariants.find(
              (v) => v.colorName === color.name && v.size === size
            );
            const override = variantOverrides[comboKey] ?? (old ? variantOverrides[old.id] : undefined);
            const variantId = old?.id ?? `${prodInput.id}_${cIdx}_${sizeCode}_${Date.now().toString().slice(-4)}`;

            rebuiltVariants.push({
              id: variantId,
              productId: prodInput.id,
              sku: override?.sku ?? old?.sku ?? `${prodInput.skuPrefix}-${colorCode}-${sizeCode}`,
              colorName: color.name,
              colorHex: color.hex,
              size,
              stock: override?.stock !== undefined ? Math.max(0, override.stock) : old?.stock ?? 12,
              reservedStock: old?.reservedStock ?? 0,
              lowStockThreshold: override?.lowStockThreshold ?? old?.lowStockThreshold ?? 5,
            });
          });
        });

        const otherVariants = prev.variants.filter((v) => v.productId !== prodInput.id);
        const allVariants = [...otherVariants, ...rebuiltVariants];

        const totalStock = rebuiltVariants.reduce((sum, v) => sum + v.stock, 0);
        const hasLow = rebuiltVariants.some((v) => v.stock > 0 && v.stock <= v.lowStockThreshold);

        savedRecord = {
          ...prodInput,
          inStock: totalStock > 0,
          lowStock: hasLow,
          createdAt: existingProd?.createdAt ?? now,
          updatedAt: now,
        };

        const nextProducts =
          isEdit && existingProd
            ? prev.products.map((p) => (p.id === prodInput.id ? savedRecord : p))
            : [savedRecord, ...prev.products];

        return {
          ...prev,
          products: nextProducts,
          variants: allVariants,
        };
      });

      return savedRecord;
    },
    [commit]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      commit((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
        variants: prev.variants.filter((v) => v.productId !== productId),
      }));
    },
    [commit]
  );

  const duplicateProduct = useCallback(
    (productId: string): StoreProductRecord | null => {
      const src = db.products.find((p) => p.id === productId);
      if (!src) return null;
      const newId = `p_${Date.now().toString().slice(-6)}`;
      const copy = {
        ...src,
        id: newId,
        slug: `${src.slug}-copy-${newId.slice(-3)}`,
        skuPrefix: `${src.skuPrefix}-CPY`,
        name: `${src.name} (Copy)`,
        status: 'draft' as const,
      };
      return saveProduct(copy, {}, false);
    },
    [db.products, saveProduct]
  );

  const toggleProductPublish = useCallback(
    (productId: string) => {
      commit((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId
            ? {
                ...p,
                status: p.status === 'published' ? 'draft' : 'published',
                updatedAt: new Date().toISOString(),
              }
            : p
        ),
      }));
    },
    [commit]
  );

  const saveCategory = useCallback(
    (cat: CategoryRecord) => {
      commit((prev) => {
        const exists = prev.categories.some((c) => c.id === cat.id);
        return {
          ...prev,
          categories: exists
            ? prev.categories.map((c) => (c.id === cat.id ? cat : c))
            : [...prev.categories, cat],
        };
      });
    },
    [commit]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
    },
    [commit]
  );

  const saveCollection = useCallback(
    (col: CollectionRecord) => {
      commit((prev) => {
        const exists = prev.collections.some((c) => c.id === col.id);
        return {
          ...prev,
          collections: exists
            ? prev.collections.map((c) => (c.id === col.id ? col : c))
            : [...prev.collections, col],
        };
      });
    },
    [commit]
  );

  const deleteCollection = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        collections: prev.collections.filter((c) => c.id !== id),
      }));
    },
    [commit]
  );

  const adjustVariantStock = useCallback(
    (
      variantId: string,
      delta: number,
      reason: InventoryTransaction['reason'],
      referenceId?: string,
      actor = 'admin'
    ): { ok: boolean; error?: string } => {
      const target = db.variants.find((v) => v.id === variantId);
      if (!target) return { ok: false, error: 'Variant not found.' };
      if (target.stock + delta < 0) {
        return { ok: false, error: 'Cannot reduce stock below 0 (oversell guard).' };
      }

      commit((prev) => {
        const v = prev.variants.find((item) => item.id === variantId);
        if (!v) return prev;
        const nextStock = Math.max(0, v.stock + delta);
        const prod = prev.products.find((p) => p.id === v.productId);
        const nextVariants = prev.variants.map((item) =>
          item.id === variantId ? { ...item, stock: nextStock } : item
        );
        const tx: InventoryTransaction = {
          id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          productId: v.productId,
          productName: prod?.name ?? v.productId,
          variantId: v.id,
          sku: v.sku,
          variantLabel: `${v.colorName} / ${v.size}`,
          delta,
          previousStock: v.stock,
          newStock: nextStock,
          reason,
          referenceId,
          actor,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          variants: nextVariants,
          products: syncProductFlags(prev.products, nextVariants),
          inventoryTransactions: [tx, ...prev.inventoryTransactions],
        };
      });

      return { ok: true };
    },
    [commit, db.variants]
  );

  const updateVariantMeta = useCallback(
    (variantId: string, patch: { sku?: string; lowStockThreshold?: number }) => {
      commit((prev) => {
        const nextVariants = prev.variants.map((v) =>
          v.id === variantId
            ? {
                ...v,
                ...(patch.sku !== undefined ? { sku: patch.sku } : {}),
                ...(patch.lowStockThreshold !== undefined
                  ? { lowStockThreshold: Math.max(0, patch.lowStockThreshold) }
                  : {}),
              }
            : v
        );
        return {
          ...prev,
          variants: nextVariants,
          products: syncProductFlags(prev.products, nextVariants),
        };
      });
    },
    [commit]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus, note?: string): { ok: boolean; error?: string } => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };
      if (!isValidOrderTransition(order.status, nextStatus)) {
        return {
          ok: false,
          error: `Invalid order transition from "${order.status}" to "${nextStatus}".`,
        };
      }

      const now = new Date().toISOString();
      commit((prev) => {
        const current = prev.orders.find((o) => o.id === orderId);
        if (!current) return prev;

        let nextVariants = [...prev.variants];
        const restockTxs: InventoryTransaction[] = [];

        // Restock items when cancelling an unshipped order or returning delivered order
        const shouldRestock =
          (nextStatus === 'Cancelled' && current.paymentStatus !== 'Failed') ||
          nextStatus === 'Returned';

        if (shouldRestock) {
          current.items.forEach((item, idx) => {
            const v = nextVariants.find((vr) => vr.id === item.variantId);
            if (v) {
              const prevStock = v.stock;
              const newStock = prevStock + item.quantity;
              nextVariants = nextVariants.map((vr) =>
                vr.id === v.id ? { ...vr, stock: newStock } : vr
              );
              restockTxs.push({
                id: `inv_rst_${Date.now()}_${idx}`,
                productId: item.productId,
                productName: item.name,
                variantId: v.id,
                sku: v.sku,
                variantLabel: `${v.colorName} / ${v.size}`,
                delta: item.quantity,
                previousStock: prevStock,
                newStock,
                reason: nextStatus === 'Cancelled' ? 'order_cancelled' : 'return_restock',
                referenceId: orderId,
                actor: 'admin',
                createdAt: now,
              });
            }
          });
        }

        const nextOrders = prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                shippingStatus:
                  nextStatus === 'Cancelled'
                    ? 'Cancelled'
                    : nextStatus === 'Delivered'
                    ? 'Delivered'
                    : o.shippingStatus,
                updatedAt: now,
                timeline: [
                  ...o.timeline,
                  {
                    id: `tl_${Date.now()}`,
                    status: nextStatus,
                    note: note || `Order status updated to ${nextStatus}`,
                    actor: 'admin',
                    timestamp: now,
                  },
                ],
              }
            : o
        );

        return {
          ...prev,
          variants: nextVariants,
          products: syncProductFlags(prev.products, nextVariants),
          inventoryTransactions: [...restockTxs, ...prev.inventoryTransactions],
          orders: nextOrders,
        };
      });

      return { ok: true };
    },
    [commit, db.orders]
  );

  const simulatePaymentStatus = useCallback(
    (paymentId: string, status: 'Paid' | 'Failed' | 'Pending') => {
      const now = new Date().toISOString();
      commit((prev) => {
        const pay = prev.payments.find((p) => p.id === paymentId);
        if (!pay) return prev;
        return {
          ...prev,
          payments: prev.payments.map((p) =>
            p.id === paymentId
              ? { ...p, status, signatureVerified: status === 'Paid', updatedAt: now }
              : p
          ),
          orders: prev.orders.map((o) =>
            o.id === pay.orderId
              ? {
                  ...o,
                  paymentStatus: status,
                  status: status === 'Paid' && o.status === 'Pending' ? 'Confirmed' : o.status,
                  updatedAt: now,
                  timeline: [
                    ...o.timeline,
                    {
                      id: `tl_${Date.now()}`,
                      status: `Payment ${status}`,
                      note: `Razorpay Demo payment marked as ${status}`,
                      actor: 'admin (Demo Mode)',
                      timestamp: now,
                    },
                  ],
                }
              : o
          ),
        };
      });
    },
    [commit]
  );

  const processDemoRefund = useCallback(
    (
      paymentId: string,
      amount: number,
      reason: string,
      returnId?: string
    ): { ok: boolean; error?: string } => {
      const pay = db.payments.find((p) => p.id === paymentId);
      if (!pay) return { ok: false, error: 'Payment record not found.' };
      if (pay.status !== 'Paid' && pay.status !== 'Partially Refunded') {
        return { ok: false, error: 'Only paid transactions can be refunded.' };
      }
      const remaining = pay.amount - pay.refundedAmount;
      if (amount <= 0 || amount > remaining) {
        return {
          ok: false,
          error: `Refund amount must be between ₹1 and remaining refundable balance (${remaining}).`,
        };
      }

      const now = new Date().toISOString();
      commit((prev) => {
        const targetPay = prev.payments.find((p) => p.id === paymentId);
        if (!targetPay) return prev;
        const nextRefunded = targetPay.refundedAmount + amount;
        const isFull = nextRefunded >= targetPay.amount;

        const refundRow = {
          id: `ref_${Date.now()}`,
          returnId,
          orderId: targetPay.orderId,
          paymentId: targetPay.id,
          amount,
          status: 'Successful' as const,
          mode: 'DEMO' as const,
          referenceId: `rfnd_demo_${Math.random().toString(36).slice(2, 9).toUpperCase()}`,
          reason: reason || 'Demo refund processed by admin',
          createdAt: now,
        };

        return {
          ...prev,
          refunds: [refundRow, ...prev.refunds],
          payments: prev.payments.map((p) =>
            p.id === paymentId
              ? {
                  ...p,
                  refundedAmount: nextRefunded,
                  status: isFull ? 'Refunded' : 'Partially Refunded',
                  refundStatus: 'Successful',
                  updatedAt: now,
                }
              : p
          ),
          orders: prev.orders.map((o) =>
            o.id === targetPay.orderId
              ? {
                  ...o,
                  paymentStatus: isFull ? 'Refunded' : 'Partially Refunded',
                  status: isFull ? 'Refunded' : o.status,
                  updatedAt: now,
                  timeline: [
                    ...o.timeline,
                    {
                      id: `tl_${Date.now()}`,
                      status: isFull ? 'Refunded' : 'Partial Refund',
                      note: `Razorpay Demo refund of ₹${amount.toLocaleString('en-IN')} (${reason})`,
                      actor: 'admin',
                      timestamp: now,
                    },
                  ],
                }
              : o
          ),
          returns: returnId
            ? prev.returns.map((r) =>
                r.id === returnId ? { ...r, status: 'Completed', updatedAt: now } : r
              )
            : prev.returns,
        };
      });

      return { ok: true };
    },
    [commit, db.payments]
  );

  const createDemoShipment = useCallback(
    (
      orderId: string,
      courier: string
    ): { ok: true; shipment: ShipmentRecord } | { ok: false; error: string } => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };
      const existing = db.shipments.find((s) => s.orderId === orderId && s.status !== 'Cancelled');
      if (existing) {
        return { ok: false, error: `Active demo shipment (${existing.awbNumber}) already exists for ${orderId}.` };
      }

      const now = new Date().toISOString();
      const shipment: ShipmentRecord = {
        id: `shp_${Date.now()}`,
        orderId,
        provider: 'Shiprocket',
        mode: 'DEMO',
        courier,
        awbNumber: generateDemoAwb(),
        status: 'Shipment Created',
        estimatedDelivery: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
        events: [
          {
            id: `se_${Date.now()}`,
            shipmentId: `shp_${Date.now()}`,
            status: 'Shipment Created',
            location: db.settings.shiprocketPickupLocation,
            description: `Demo shipment created with ${courier}`,
            timestamp: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      commit((prev) => ({
        ...prev,
        shipments: [shipment, ...prev.shipments],
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                shippingStatus: 'Shipment Created',
                status: o.status === 'Pending' || o.status === 'Confirmed' ? 'Packed' : o.status,
                updatedAt: now,
                timeline: [
                  ...o.timeline,
                  {
                    id: `tl_${Date.now()}`,
                    status: 'Shipment Created',
                    note: `Shiprocket Demo AWB ${shipment.awbNumber} (${courier})`,
                    actor: 'admin',
                    timestamp: now,
                  },
                ],
              }
            : o
        ),
      }));

      return { ok: true, shipment };
    },
    [commit, db.orders, db.settings.shiprocketPickupLocation, db.shipments]
  );

  const updateDemoShipmentStatus = useCallback(
    (shipmentId: string, status: ShipmentStatus, location: string, description: string) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const target = prev.shipments.find((s) => s.id === shipmentId);
        if (!target) return prev;

        const nextShipments = prev.shipments.map((s) =>
          s.id === shipmentId
            ? {
                ...s,
                status,
                updatedAt: now,
                events: [
                  ...s.events,
                  {
                    id: `se_${Date.now()}`,
                    shipmentId,
                    status,
                    location: location || 'Mumbai Hub',
                    description: description || `Shipment status updated to ${status} (Demo)`,
                    timestamp: now,
                  },
                ],
              }
            : s
        );

        const nextOrders = prev.orders.map((o) => {
          if (o.id !== target.orderId) return o;
          let mappedOrderStatus = o.status;
          if (status === 'Delivered') mappedOrderStatus = 'Delivered';
          else if (status === 'Picked Up' || status === 'In Transit' || status === 'Out for Delivery') {
            if (['Pending', 'Confirmed', 'Processing', 'Packed'].includes(o.status)) {
              mappedOrderStatus = 'Shipped';
            }
          } else if (status === 'RTO') {
            mappedOrderStatus = 'Returned';
          } else if (status === 'Cancelled' && o.status !== 'Delivered') {
            mappedOrderStatus = 'Cancelled';
          }

          return {
            ...o,
            shippingStatus: status,
            status: mappedOrderStatus,
            updatedAt: now,
            timeline: [
              ...o.timeline,
              {
                id: `tl_${Date.now()}`,
                status: `Shipping: ${status}`,
                note: `${description || status} — ${location || 'Transit Hub'} (Shiprocket Demo)`,
                actor: 'Shiprocket Demo',
                timestamp: now,
              },
            ],
          };
        });

        return {
          ...prev,
          shipments: nextShipments,
          orders: nextOrders,
        };
      });
    },
    [commit]
  );

  const saveCoupon = useCallback(
    (coupon: CouponRecord) => {
      commit((prev) => {
        const clean = { ...coupon, code: coupon.code.trim().toUpperCase() };
        const exists = prev.coupons.some((c) => c.id === clean.id);
        return {
          ...prev,
          coupons: exists
            ? prev.coupons.map((c) => (c.id === clean.id ? clean : c))
            : [clean, ...prev.coupons],
        };
      });
    },
    [commit]
  );

  const deleteCoupon = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, coupons: prev.coupons.filter((c) => c.id !== id) }));
    },
    [commit]
  );

  const toggleCouponActive = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        coupons: prev.coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
      }));
    },
    [commit]
  );

  const updateCustomerStatus = useCallback(
    (customerId: string, status: CustomerRecord['status']) => {
      commit((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === customerId ? { ...c, status } : c)),
      }));
    },
    [commit]
  );

  const updateCustomerNotes = useCallback(
    (customerId: string, notes: string) => {
      commit((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === customerId ? { ...c, notes } : c)),
      }));
    },
    [commit]
  );

  const createSupportTicket = useCallback(
    (input: {
      customerName: string;
      customerEmail: string;
      orderId?: string;
      subject: string;
      category: TicketCategory;
      message: string;
    }): SupportTicketRecord => {
      const now = new Date().toISOString();
      const ticketId = `TCK-${204 + db.supportTickets.length}`;
      const matchedCust = db.customers.find(
        (c) => c.email.toLowerCase() === input.customerEmail.trim().toLowerCase()
      );
      const priority: TicketPriority =
        input.category === 'Payment Issues' || input.category === 'Order Issues' ? 'High' : 'Normal';

      const ticket: SupportTicketRecord = {
        id: ticketId,
        customerId: matchedCust?.id,
        customerName: input.customerName.trim(),
        customerEmail: input.customerEmail.trim(),
        orderId: input.orderId?.trim() || undefined,
        subject: input.subject.trim(),
        category: input.category,
        priority,
        status: 'Open',
        messages: [
          {
            id: `msg_${Date.now()}`,
            ticketId,
            senderType: 'customer',
            senderName: input.customerName.trim(),
            body: input.message.trim(),
            createdAt: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      commit((prev) => ({
        ...prev,
        supportTickets: [ticket, ...prev.supportTickets],
      }));
      return ticket;
    },
    [commit, db.customers, db.supportTickets.length]
  );

  const replySupportTicket = useCallback(
    (
      ticketId: string,
      body: string,
      senderType: 'admin' | 'internal_note',
      senderName = 'THVIZN Support Desk'
    ) => {
      if (!body.trim()) return;
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status:
                  senderType === 'admin' && t.status === 'Open' ? 'In Progress' : t.status,
                updatedAt: now,
                messages: [
                  ...t.messages,
                  {
                    id: `msg_${Date.now()}`,
                    ticketId,
                    senderType,
                    senderName: senderType === 'internal_note' ? 'Internal Note (Admin)' : senderName,
                    body: body.trim(),
                    createdAt: now,
                  },
                ],
              }
            : t
        ),
      }));
    },
    [commit]
  );

  const updateSupportTicketMeta = useCallback(
    (
      ticketId: string,
      patch: Partial<Pick<SupportTicketRecord, 'status' | 'priority' | 'orderId'>>
    ) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) =>
          t.id === ticketId ? { ...t, ...patch, updatedAt: now } : t
        ),
      }));
    },
    [commit]
  );

  const updateReturnStatus = useCallback(
    (returnId: string, status: ReturnStatus) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        returns: prev.returns.map((r) =>
          r.id === returnId ? { ...r, status, updatedAt: now } : r
        ),
      }));
    },
    [commit]
  );

  const addNewsletterSubscriber = useCallback(
    (email: string) => {
      const clean = email.trim().toLowerCase();
      if (!clean) return { ok: false, message: 'Enter a valid email address.' };
      const exists = db.newsletterSubscribers.some((n) => n.email.toLowerCase() === clean);
      if (exists) {
        return { ok: true, message: 'Email is already registered for drop alerts.' };
      }
      commit((prev) => ({
        ...prev,
        newsletterSubscribers: [
          {
            id: `nl_${Date.now()}`,
            email: clean,
            subscribedAt: new Date().toISOString(),
            active: true,
          },
          ...prev.newsletterSubscribers,
        ],
      }));
      return { ok: true, message: 'Subscribed to THVIZN Drop Alerts.' };
    },
    [commit, db.newsletterSubscribers]
  );

  const toggleNewsletterSubscriber = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        newsletterSubscribers: prev.newsletterSubscribers.map((n) =>
          n.id === id ? { ...n, active: !n.active } : n
        ),
      }));
    },
    [commit]
  );

  const deleteNewsletterSubscriber = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        newsletterSubscribers: prev.newsletterSubscribers.filter((n) => n.id !== id),
      }));
    },
    [commit]
  );

  const updateCMS = useCallback(
    (cms: HomepageCMSContent) => {
      commit((prev) => ({ ...prev, cms }));
    },
    [commit]
  );

  const updateSettings = useCallback(
    (settings: StoreSettingsRecord) => {
      commit((prev) => ({ ...prev, settings }));
    },
    [commit]
  );

  const updateAdminProfile = useCallback(
    (adminProfile: AdminUserProfile) => {
      commit((prev) => ({ ...prev, adminProfile }));
    },
    [commit]
  );

  const clearTransactionalData = useCallback(() => {
    commit((prev) => ({
      ...prev,
      orders: [],
      payments: [],
      shipments: [],
      customers: [],
      supportTickets: [],
      returns: [],
      refunds: [],
      couponRedemptions: [],
      inventoryTransactions: [],
    }));
  }, [commit]);

  const resetDemoDatabase = useCallback(() => {
    const fresh = buildInitialSeedDatabase();
    saveDatabaseState(fresh);
    setDb(fresh);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        db,
        publishedProducts,
        getVariantStock,
        getVariantByCombo,
        validateCoupon,
        placeStorefrontOrder,
        addNewsletterSubscriber,
        toggleNewsletterSubscriber,
        deleteNewsletterSubscriber,
        createSupportTicket,
        replySupportTicket,
        updateSupportTicketMeta,
        saveProduct,
        deleteProduct,
        duplicateProduct,
        toggleProductPublish,
        saveCategory,
        deleteCategory,
        saveCollection,
        deleteCollection,
        adjustVariantStock,
        updateVariantMeta,
        updateOrderStatus,
        simulatePaymentStatus,
        processDemoRefund,
        createDemoShipment,
        updateDemoShipmentStatus,
        saveCoupon,
        deleteCoupon,
        toggleCouponActive,
        updateCustomerStatus,
        updateCustomerNotes,
        updateReturnStatus,
        updateCMS,
        updateSettings,
        updateAdminProfile,
        clearTransactionalData,
        resetDemoDatabase,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
