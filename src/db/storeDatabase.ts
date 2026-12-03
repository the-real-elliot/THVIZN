import { CATEGORIES, COLLECTIONS, PRODUCTS } from '../data/products';
import type {
  CategoryRecord,
  CollectionRecord,
  CouponRecord,
  CustomerRecord,
  HomepageCMSContent,
  InventoryTransaction,
  OrderRecord,
  PaymentRecord,
  ProductVariant,
  RefundRecord,
  ReturnRequestRecord,
  ShipmentRecord,
  StoreDatabaseState,
  StoreProductRecord,
  StoreSettingsRecord,
  SupportTicketRecord,
} from './types';

export const DB_STORAGE_KEY = 'thvizn_store_db_v1';

const daysAgoIso = (days: number, hourOffset = 11): string => {
  const now = Date.now();
  const d = new Date(now - days * 86400000);
  d.setHours(hourOffset, 24, 0, 0);
  if (d.getTime() > now) {
    d.setTime(now - (days * 86400000 + 3600000));
  }
  return d.toISOString();
};

const daysAheadDate = (days: number): string => {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
};

function buildInitialCatalog(): {
  products: StoreProductRecord[];
  variants: ProductVariant[];
  inventoryTransactions: InventoryTransaction[];
} {
  const products: StoreProductRecord[] = [];
  const variants: ProductVariant[] = [];
  const inventoryTransactions: InventoryTransaction[] = [];

  PRODUCTS.forEach((p, pIdx) => {
    const skuPrefix = `THV-${p.id.toUpperCase()}`;
    const createdAt = `${p.releasedAt}T09:00:00.000Z`;

    p.colors.forEach((color, cIdx) => {
      const colorCode = color.name
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 3)
        .toUpperCase();

      p.sizes.forEach((size, sIdx) => {
        const sizeCode = size === 'ONE SIZE' ? 'OS' : size;
        let initialStock = 14 + ((pIdx + cIdx + sIdx) % 9);
        if (!p.inStock) {
          initialStock = 0;
        } else if (p.lowStock && (size === 'M' || size === 'L' || size === 'ONE SIZE')) {
          initialStock = 3;
        } else if (pIdx === 0 && cIdx === 0 && size === 'S') {
          initialStock = 4;
        }

        const variantId = `${p.id}_${cIdx}_${sizeCode}`;
        const sku = `${skuPrefix}-${colorCode}-${sizeCode}`;
        variants.push({
          id: variantId,
          productId: p.id,
          sku,
          colorName: color.name,
          colorHex: color.hex,
          size,
          stock: initialStock,
          reservedStock: 0,
          lowStockThreshold: 5,
        });
      });
    });

    const prodVariants = variants.filter((v) => v.productId === p.id);
    const totalStock = prodVariants.reduce((sum, v) => sum + v.stock, 0);
    const hasLow = prodVariants.some((v) => v.stock > 0 && v.stock <= v.lowStockThreshold);

    products.push({
      id: p.id,
      slug: p.slug,
      skuPrefix,
      name: p.name,
      shortTag: p.shortTag,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      category: p.category,
      collections: [...p.collections],
      tags: [
        p.category.replace('-', ' '),
        ...(p.isNewArrival ? ['new arrival'] : []),
        ...(p.isBestseller ? ['bestseller'] : []),
        p.specs.gsm.toLowerCase(),
      ],
      sizes: [...p.sizes],
      colors: p.colors.map((c) => ({ ...c, images: [...c.images] })),
      status: 'published',
      inStock: totalStock > 0,
      lowStock: hasLow,
      isNewArrival: Boolean(p.isNewArrival),
      isBestseller: Boolean(p.isBestseller),
      isFeatured: pIdx < 4,
      popularityScore: p.popularityScore,
      releasedAt: p.releasedAt,
      createdAt,
      updatedAt: createdAt,
      specs: { ...p.specs },
    });
  });

  variants.slice(0, 6).forEach((v, idx) => {
    const prod = products.find((p) => p.id === v.productId);
    inventoryTransactions.push({
      id: `inv_seed_${idx + 1}`,
      productId: v.productId,
      productName: prod?.name ?? v.productId,
      variantId: v.id,
      sku: v.sku,
      variantLabel: `${v.colorName} / ${v.size}`,
      delta: v.stock,
      previousStock: 0,
      newStock: v.stock,
      reason: 'initial_seed',
      actor: 'System Seed',
      createdAt: daysAgoIso(18 - idx),
    });
  });

  return { products, variants, inventoryTransactions };
}

export function buildInitialSeedDatabase(): StoreDatabaseState {
  const { products, variants, inventoryTransactions } = buildInitialCatalog();

  const categories: CategoryRecord[] = CATEGORIES.map((c, idx) => ({
    id: `cat_${idx + 1}`,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline,
    image: c.image,
    active: true,
  }));

  const collections: CollectionRecord[] = COLLECTIONS.map((col, idx) => ({
    id: `col_${idx + 1}`,
    slug: col.slug,
    title: col.title,
    eyebrow: col.eyebrow,
    description: col.description,
    image: col.image,
    featured: idx < 2,
    active: true,
  }));

  const customers: CustomerRecord[] = [
    {
      id: 'cust_01',
      name: 'Aarav Kulkarni',
      email: 'aarav.k@example.in',
      phone: '+91 98201 44210',
      registeredAt: daysAgoIso(45),
      status: 'VIP',
      addresses: [
        {
          line1: '1402 Seaface Residency, Worli',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400018',
          country: 'India',
        },
      ],
    },
    {
      id: 'cust_02',
      name: 'Rhea Sengupta',
      email: 'rhea.sengupta@example.in',
      phone: '+91 98114 78022',
      registeredAt: daysAgoIso(32),
      status: 'Active',
      addresses: [
        {
          line1: 'C-44 Defence Colony',
          city: 'New Delhi',
          state: 'Delhi',
          pincode: '110024',
          country: 'India',
        },
      ],
    },
    {
      id: 'cust_03',
      name: 'Kabir Menon',
      email: 'kabir.menon@example.in',
      phone: '+91 99004 12890',
      registeredAt: daysAgoIso(19),
      status: 'Active',
      addresses: [
        {
          line1: '718 12th Main, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560038',
          country: 'India',
        },
      ],
    },
    {
      id: 'cust_04',
      name: 'Zoya Merchant',
      email: 'zoya.m@example.in',
      phone: '+91 97693 55102',
      registeredAt: daysAgoIso(9),
      status: 'Active',
      addresses: [
        {
          line1: '205 Pali Hill Road, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400050',
          country: 'India',
        },
      ],
    },
    {
      id: 'cust_05',
      name: 'Devansh Sharma',
      email: 'devansh.sharma@example.in',
      phone: '+91 98290 66118',
      registeredAt: daysAgoIso(3),
      status: 'Active',
      addresses: [
        {
          line1: '48 Lane 6, Koregaon Park',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411001',
          country: 'India',
        },
      ],
    },
  ];

  const coupons: CouponRecord[] = [
    {
      id: 'cpn_welcome10',
      code: 'WELCOME10',
      description: '10% welcome discount on orders above ₹999',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 999,
      maxDiscountAmount: 1000,
      startDate: '2026-01-01',
      expiryDate: daysAheadDate(180),
      totalUsageLimit: 500,
      perCustomerLimit: 2,
      applicableCategories: [],
      applicableProductIds: [],
      active: true,
      usedCount: 2,
      createdAt: daysAgoIso(40),
    },
    {
      id: 'cpn_thvizn200',
      code: 'THVIZN200',
      description: 'Flat ₹200 off orders above ₹1,499',
      discountType: 'fixed',
      discountValue: 200,
      minOrderAmount: 1499,
      startDate: '2026-01-01',
      expiryDate: daysAheadDate(120),
      totalUsageLimit: 300,
      perCustomerLimit: 3,
      applicableCategories: [],
      applicableProductIds: [],
      active: true,
      usedCount: 1,
      createdAt: daysAgoIso(30),
    },
    {
      id: 'cpn_freeship',
      code: 'FREESHIP',
      description: 'Free shipping on any order value',
      discountType: 'free_shipping',
      discountValue: 0,
      minOrderAmount: 0,
      startDate: '2026-01-01',
      expiryDate: daysAheadDate(365),
      totalUsageLimit: 1000,
      perCustomerLimit: 5,
      applicableCategories: [],
      applicableProductIds: [],
      active: true,
      usedCount: 1,
      createdAt: daysAgoIso(25),
    },
    {
      id: 'cpn_drop15',
      code: 'DROP15',
      description: '15% off Season 04 orders above ₹2,499 (up to ₹1,200)',
      discountType: 'percentage',
      discountValue: 15,
      minOrderAmount: 2499,
      maxDiscountAmount: 1200,
      startDate: '2026-01-01',
      expiryDate: daysAheadDate(90),
      totalUsageLimit: 200,
      perCustomerLimit: 1,
      applicableCategories: [],
      applicableProductIds: [],
      active: true,
      usedCount: 1,
      createdAt: daysAgoIso(12),
    },
  ];

  const orders: OrderRecord[] = [
    {
      id: 'THV-1041',
      customerId: 'cust_01',
      customerName: 'Aarav Kulkarni',
      customerEmail: 'aarav.k@example.in',
      customerPhone: '+91 98201 44210',
      shippingAddress: customers[0].addresses[0],
      items: [
        {
          id: 'oi_1',
          orderId: 'THV-1041',
          productId: 'p08',
          variantId: 'p08_0_L',
          sku: 'THV-P08-VOI-L',
          slug: 'vortex-440-boxy-hoodie',
          name: 'Vortex 440 GSM Boxy Hoodie',
          colorName: 'Void Black',
          colorHex: '#121214',
          size: 'L',
          unitPrice: 3999,
          quantity: 1,
          lineTotal: 3999,
          image: '/images/products/p08-front.webp',
        },
        {
          id: 'oi_2',
          orderId: 'THV-1041',
          productId: 'p01',
          variantId: 'p01_0_M',
          sku: 'THV-P01-WAS-M',
          slug: 'monolith-heavyweight-boxy-tee',
          name: 'Monolith Heavyweight Boxy Tee',
          colorName: 'Washed Black',
          colorHex: '#222224',
          size: 'M',
          unitPrice: 1899,
          quantity: 1,
          lineTotal: 1899,
          image: '/images/products/p01-front.webp',
        },
      ],
      subtotal: 5898,
      discountAmount: 885,
      couponCode: 'DROP15',
      shippingFee: 0,
      totalAmount: 5013,
      status: 'Delivered',
      paymentStatus: 'Paid',
      shippingStatus: 'Delivered',
      timeline: [
        { id: 't1', status: 'Pending', note: 'Order placed via storefront checkout', actor: 'Customer', timestamp: daysAgoIso(12, 10) },
        { id: 't2', status: 'Confirmed', note: 'Razorpay Demo payment verified', actor: 'System', timestamp: daysAgoIso(12, 10) },
        { id: 't3', status: 'Shipped', note: 'Dispatched via BlueDart Express Air (Demo)', actor: 'admin', timestamp: daysAgoIso(11, 14) },
        { id: 't4', status: 'Delivered', note: 'Delivered to customer in Worli, Mumbai', actor: 'Shiprocket Demo', timestamp: daysAgoIso(9, 16) },
      ],
      createdAt: daysAgoIso(12, 10),
      updatedAt: daysAgoIso(9, 16),
    },
    {
      id: 'THV-1042',
      customerId: 'cust_02',
      customerName: 'Rhea Sengupta',
      customerEmail: 'rhea.sengupta@example.in',
      customerPhone: '+91 98114 78022',
      shippingAddress: customers[1].addresses[0],
      items: [
        {
          id: 'oi_3',
          orderId: 'THV-1042',
          productId: 'p16',
          variantId: 'p16_0_M',
          sku: 'THV-P16-MAT-M',
          slug: 'utility-6-pocket-parachute-cargo',
          name: 'Utility 6-Pocket Parachute Cargo',
          colorName: 'Matte Black',
          colorHex: '#171719',
          size: 'M',
          unitPrice: 3599,
          quantity: 1,
          lineTotal: 3599,
          image: '/images/products/p16-front.webp',
        },
      ],
      subtotal: 3599,
      discountAmount: 360,
      couponCode: 'WELCOME10',
      shippingFee: 0,
      totalAmount: 3239,
      status: 'Shipped',
      paymentStatus: 'Paid',
      shippingStatus: 'In Transit',
      timeline: [
        { id: 't5', status: 'Pending', note: 'Order placed via storefront checkout', actor: 'Customer', timestamp: daysAgoIso(6, 13) },
        { id: 't6', status: 'Confirmed', note: 'Razorpay Demo UPI verified', actor: 'System', timestamp: daysAgoIso(6, 13) },
        { id: 't7', status: 'Shipped', note: 'Handed over to Delhivery Surface (Demo)', actor: 'admin', timestamp: daysAgoIso(5, 11) },
      ],
      createdAt: daysAgoIso(6, 13),
      updatedAt: daysAgoIso(5, 11),
    },
    {
      id: 'THV-1043',
      customerId: 'cust_03',
      customerName: 'Kabir Menon',
      customerEmail: 'kabir.menon@example.in',
      customerPhone: '+91 99004 12890',
      shippingAddress: customers[2].addresses[0],
      items: [
        {
          id: 'oi_4',
          orderId: 'THV-1043',
          productId: 'p19',
          variantId: 'p19_0_L',
          sku: 'THV-P19-CHA-L',
          slug: 'shell-workwear-cropped-blouson',
          name: 'Shell Workwear Cropped Blouson',
          colorName: 'Charcoal Canvas',
          colorHex: '#262729',
          size: 'L',
          unitPrice: 5499,
          quantity: 1,
          lineTotal: 5499,
          image: '/images/products/p19-front.webp',
        },
      ],
      subtotal: 5499,
      discountAmount: 0,
      couponCode: null,
      shippingFee: 0,
      totalAmount: 5499,
      status: 'Processing',
      paymentStatus: 'Paid',
      shippingStatus: 'Pickup Scheduled',
      timeline: [
        { id: 't8', status: 'Pending', note: 'Order placed via storefront checkout', actor: 'Customer', timestamp: daysAgoIso(2, 15) },
        { id: 't9', status: 'Confirmed', note: 'Card demo transaction captured', actor: 'System', timestamp: daysAgoIso(2, 15) },
        { id: 't10', status: 'Processing', note: 'QC & garment steaming in progress', actor: 'admin', timestamp: daysAgoIso(1, 10) },
      ],
      createdAt: daysAgoIso(2, 15),
      updatedAt: daysAgoIso(1, 10),
    },
    {
      id: 'THV-1044',
      customerId: 'cust_04',
      customerName: 'Zoya Merchant',
      customerEmail: 'zoya.m@example.in',
      customerPhone: '+91 97693 55102',
      shippingAddress: customers[3].addresses[0],
      items: [
        {
          id: 'oi_5',
          orderId: 'THV-1044',
          productId: 'p03',
          variantId: 'p03_0_M',
          sku: 'THV-P03-OBS-M',
          slug: 'distortion-puff-print-oversized-tee',
          name: 'Distortion Puff-Print Oversized Tee',
          colorName: 'Obsidian',
          colorHex: '#141416',
          size: 'M',
          unitPrice: 2299,
          quantity: 1,
          lineTotal: 2299,
          image: '/images/products/p03-front.webp',
        },
        {
          id: 'oi_6',
          orderId: 'THV-1044',
          productId: 'p21',
          variantId: 'p21_0_OS',
          sku: 'THV-P21-CHA-OS',
          slug: 'starburst-unstructured-6-panel-cap',
          name: 'Starburst Unstructured 6-Panel Cap',
          colorName: 'Chalk White',
          colorHex: '#E5E5E3',
          size: 'ONE SIZE',
          unitPrice: 1199,
          quantity: 1,
          lineTotal: 1199,
          image: '/images/products/p21-front.webp',
        },
      ],
      subtotal: 3498,
      discountAmount: 200,
      couponCode: 'THVIZN200',
      shippingFee: 0,
      totalAmount: 3298,
      status: 'Pending',
      paymentStatus: 'Pending',
      shippingStatus: 'Pending Creation',
      timeline: [
        { id: 't11', status: 'Pending', note: 'Order created awaiting Razorpay Demo capture', actor: 'Customer', timestamp: daysAgoIso(0, 10) },
      ],
      createdAt: daysAgoIso(0, 10),
      updatedAt: daysAgoIso(0, 10),
    },
    {
      id: 'THV-1045',
      customerId: 'cust_05',
      customerName: 'Devansh Sharma',
      customerEmail: 'devansh.sharma@example.in',
      customerPhone: '+91 98290 66118',
      shippingAddress: customers[4].addresses[0],
      items: [
        {
          id: 'oi_7',
          orderId: 'THV-1045',
          productId: 'p12',
          variantId: 'p12_0_L',
          sku: 'THV-P12-WAS-L',
          slug: 'selvedge-baggy-wide-denim',
          name: 'Selvedge Baggy Wide Denim',
          colorName: 'Washed Charcoal',
          colorHex: '#222427',
          size: 'L',
          unitPrice: 3499,
          quantity: 1,
          lineTotal: 3499,
          image: '/images/products/p12-front.webp',
        },
      ],
      subtotal: 3499,
      discountAmount: 0,
      couponCode: null,
      shippingFee: 0,
      totalAmount: 3499,
      status: 'Refunded',
      paymentStatus: 'Refunded',
      shippingStatus: 'RTO',
      timeline: [
        { id: 't12', status: 'Pending', note: 'Order placed', actor: 'Customer', timestamp: daysAgoIso(15, 12) },
        { id: 't13', status: 'Delivered', note: 'Delivered in Pune', actor: 'Shiprocket Demo', timestamp: daysAgoIso(12, 17) },
        { id: 't14', status: 'Returned', note: 'Return collected', actor: 'admin', timestamp: daysAgoIso(10, 11) },
        { id: 't15', status: 'Refunded', note: 'Full demo refund processed via Razorpay', actor: 'admin', timestamp: daysAgoIso(9, 14) },
      ],
      createdAt: daysAgoIso(15, 12),
      updatedAt: daysAgoIso(9, 14),
    },
    {
      id: 'THV-1046',
      customerId: 'cust_02',
      customerName: 'Rhea Sengupta',
      customerEmail: 'rhea.sengupta@example.in',
      customerPhone: '+91 98114 78022',
      shippingAddress: customers[1].addresses[0],
      items: [
        {
          id: 'oi_8',
          orderId: 'THV-1046',
          productId: 'p05',
          variantId: 'p05_0_S',
          sku: 'THV-P05-JET-S',
          slug: 'core-240-crewneck-tee',
          name: 'Core 240 Crewneck Tee',
          colorName: 'Jet Black',
          colorHex: '#121212',
          size: 'S',
          unitPrice: 1399,
          quantity: 1,
          lineTotal: 1399,
          image: '/images/products/p05-front.webp',
        },
      ],
      subtotal: 1399,
      discountAmount: 0,
      couponCode: null,
      shippingFee: 149,
      totalAmount: 1548,
      status: 'Cancelled',
      paymentStatus: 'Failed',
      shippingStatus: 'Cancelled',
      timeline: [
        { id: 't16', status: 'Pending', note: 'Order created', actor: 'Customer', timestamp: daysAgoIso(4, 16) },
        { id: 't17', status: 'Cancelled', note: 'Cancelled due to demo payment failure', actor: 'System', timestamp: daysAgoIso(4, 16) },
      ],
      createdAt: daysAgoIso(4, 16),
      updatedAt: daysAgoIso(4, 16),
    },
  ];

  const payments: PaymentRecord[] = [
    {
      id: 'pay_01',
      transactionId: 'pay_demo_9X82K1L',
      gatewayOrderId: 'order_demo_1041',
      provider: 'Razorpay',
      mode: 'DEMO',
      orderId: 'THV-1041',
      customerId: 'cust_01',
      customerName: 'Aarav Kulkarni',
      amount: 5013,
      method: 'UPI',
      status: 'Paid',
      refundStatus: 'None',
      refundedAmount: 0,
      signatureVerified: true,
      createdAt: daysAgoIso(12, 10),
      updatedAt: daysAgoIso(12, 10),
    },
    {
      id: 'pay_02',
      transactionId: 'pay_demo_7M31P9Q',
      gatewayOrderId: 'order_demo_1042',
      provider: 'Razorpay',
      mode: 'DEMO',
      orderId: 'THV-1042',
      customerId: 'cust_02',
      customerName: 'Rhea Sengupta',
      amount: 3239,
      method: 'UPI',
      status: 'Paid',
      refundStatus: 'None',
      refundedAmount: 0,
      signatureVerified: true,
      createdAt: daysAgoIso(6, 13),
      updatedAt: daysAgoIso(6, 13),
    },
    {
      id: 'pay_03',
      transactionId: 'pay_demo_4N55W2Z',
      gatewayOrderId: 'order_demo_1043',
      provider: 'Razorpay',
      mode: 'DEMO',
      orderId: 'THV-1043',
      customerId: 'cust_03',
      customerName: 'Kabir Menon',
      amount: 5499,
      method: 'Card',
      status: 'Paid',
      refundStatus: 'None',
      refundedAmount: 0,
      signatureVerified: true,
      createdAt: daysAgoIso(2, 15),
      updatedAt: daysAgoIso(2, 15),
    },
    {
      id: 'pay_04',
      transactionId: 'pay_demo_8T09A3V',
      gatewayOrderId: 'order_demo_1044',
      provider: 'Razorpay',
      mode: 'DEMO',
      orderId: 'THV-1044',
      customerId: 'cust_04',
      customerName: 'Zoya Merchant',
      amount: 3298,
      method: 'UPI',
      status: 'Pending',
      refundStatus: 'None',
      refundedAmount: 0,
      signatureVerified: false,
      createdAt: daysAgoIso(0, 10),
      updatedAt: daysAgoIso(0, 10),
    },
    {
      id: 'pay_05',
      transactionId: 'pay_demo_2K19F4R',
      gatewayOrderId: 'order_demo_1045',
      provider: 'Razorpay',
      mode: 'DEMO',
      orderId: 'THV-1045',
      customerId: 'cust_05',
      customerName: 'Devansh Sharma',
      amount: 3499,
      method: 'NetBanking',
      status: 'Refunded',
      refundStatus: 'Successful',
      refundedAmount: 3499,
      signatureVerified: true,
      createdAt: daysAgoIso(15, 12),
      updatedAt: daysAgoIso(9, 14),
    },
    {
      id: 'pay_06',
      transactionId: 'pay_demo_1B04D7C',
      gatewayOrderId: 'order_demo_1046',
      provider: 'Razorpay',
      mode: 'DEMO',
      orderId: 'THV-1046',
      customerId: 'cust_02',
      customerName: 'Rhea Sengupta',
      amount: 1548,
      method: 'Card',
      status: 'Failed',
      refundStatus: 'None',
      refundedAmount: 0,
      signatureVerified: false,
      createdAt: daysAgoIso(4, 16),
      updatedAt: daysAgoIso(4, 16),
    },
  ];

  const shipments: ShipmentRecord[] = [
    {
      id: 'shp_01',
      orderId: 'THV-1041',
      provider: 'Shiprocket',
      mode: 'DEMO',
      courier: 'BlueDart Express Air (Demo)',
      awbNumber: 'SR-DEMO-8841209341',
      status: 'Delivered',
      estimatedDelivery: daysAgoIso(9).slice(0, 10),
      events: [
        { id: 'se1', shipmentId: 'shp_01', status: 'Shipment Created', location: 'Lower Parel, Mumbai', description: 'Demo AWB assigned via Shiprocket simulator', timestamp: daysAgoIso(11, 10) },
        { id: 'se2', shipmentId: 'shp_01', status: 'Picked Up', location: 'Mumbai Studio Hub', description: 'Parcel collected by BlueDart courier', timestamp: daysAgoIso(11, 14) },
        { id: 'se3', shipmentId: 'shp_01', status: 'Out for Delivery', location: 'Worli Delivery Centre', description: 'Out for final delivery', timestamp: daysAgoIso(9, 10) },
        { id: 'se4', shipmentId: 'shp_01', status: 'Delivered', location: 'Worli, Mumbai', description: 'Signed by Aarav Kulkarni', timestamp: daysAgoIso(9, 16) },
      ],
      createdAt: daysAgoIso(11, 10),
      updatedAt: daysAgoIso(9, 16),
    },
    {
      id: 'shp_02',
      orderId: 'THV-1042',
      provider: 'Shiprocket',
      mode: 'DEMO',
      courier: 'Delhivery Surface (Demo)',
      awbNumber: 'SR-DEMO-7731904412',
      status: 'In Transit',
      estimatedDelivery: daysAheadDate(2),
      events: [
        { id: 'se5', shipmentId: 'shp_02', status: 'Shipment Created', location: 'Lower Parel, Mumbai', description: 'Manifest generated (Demo)', timestamp: daysAgoIso(5, 11) },
        { id: 'se6', shipmentId: 'shp_02', status: 'Picked Up', location: 'Mumbai Hub', description: 'Picked up by Delhivery courier', timestamp: daysAgoIso(5, 16) },
        { id: 'se7', shipmentId: 'shp_02', status: 'In Transit', location: 'Jaipur Linehaul Hub', description: 'In transit towards New Delhi NCR', timestamp: daysAgoIso(2, 8) },
      ],
      createdAt: daysAgoIso(5, 11),
      updatedAt: daysAgoIso(2, 8),
    },
    {
      id: 'shp_03',
      orderId: 'THV-1043',
      provider: 'Shiprocket',
      mode: 'DEMO',
      courier: 'Xpressbees Next-Day (Demo)',
      awbNumber: 'SR-DEMO-6612098871',
      status: 'Pickup Scheduled',
      estimatedDelivery: daysAheadDate(3),
      events: [
        { id: 'se8', shipmentId: 'shp_03', status: 'Shipment Created', location: 'Lower Parel, Mumbai', description: 'Demo shipment label ready', timestamp: daysAgoIso(1, 10) },
        { id: 'se9', shipmentId: 'shp_03', status: 'Pickup Scheduled', location: 'Mumbai Studio', description: 'Courier pickup scheduled', timestamp: daysAgoIso(1, 11) },
      ],
      createdAt: daysAgoIso(1, 10),
      updatedAt: daysAgoIso(1, 11),
    },
  ];

  const returns: ReturnRequestRecord[] = [
    {
      id: 'ret_01',
      orderId: 'THV-1045',
      customerId: 'cust_05',
      customerName: 'Devansh Sharma',
      reason: 'Size fit preference — needed XL instead of L',
      itemsSummary: 'Selvedge Baggy Wide Denim (Washed Charcoal / L)',
      refundAmount: 3499,
      status: 'Completed',
      createdAt: daysAgoIso(11, 14),
      updatedAt: daysAgoIso(9, 14),
    },
    {
      id: 'ret_02',
      orderId: 'THV-1041',
      customerId: 'cust_01',
      customerName: 'Aarav Kulkarni',
      reason: 'Exchange request for Monolith Tee M to L',
      itemsSummary: 'Monolith Heavyweight Boxy Tee (Washed Black / M)',
      refundAmount: 1899,
      status: 'Requested',
      createdAt: daysAgoIso(1, 15),
      updatedAt: daysAgoIso(1, 15),
    },
  ];

  const refunds: RefundRecord[] = [
    {
      id: 'ref_01',
      returnId: 'ret_01',
      orderId: 'THV-1045',
      paymentId: 'pay_05',
      amount: 3499,
      status: 'Successful',
      mode: 'DEMO',
      referenceId: 'rfnd_demo_2K19F4R',
      reason: 'Full return refund completed',
      createdAt: daysAgoIso(9, 14),
    },
  ];

  const supportTickets: SupportTicketRecord[] = [
    {
      id: 'TCK-201',
      customerId: 'cust_02',
      customerName: 'Rhea Sengupta',
      customerEmail: 'rhea.sengupta@example.in',
      orderId: 'THV-1042',
      subject: 'Delivery ETA update for New Delhi shipment',
      category: 'Delivery Issues',
      priority: 'High',
      status: 'Open',
      messages: [
        {
          id: 'm1',
          ticketId: 'TCK-201',
          senderType: 'customer',
          senderName: 'Rhea Sengupta',
          body: 'Hi team, my parachute cargos show In Transit at Jaipur hub since yesterday. Will they deliver by Friday?',
          createdAt: daysAgoIso(1, 12),
        },
      ],
      createdAt: daysAgoIso(1, 12),
      updatedAt: daysAgoIso(1, 12),
    },
    {
      id: 'TCK-202',
      customerId: 'cust_01',
      customerName: 'Aarav Kulkarni',
      customerEmail: 'aarav.k@example.in',
      orderId: 'THV-1041',
      subject: 'Boxy Tee M to L size swap inquiry',
      category: 'Returns',
      priority: 'Normal',
      status: 'In Progress',
      messages: [
        {
          id: 'm2',
          ticketId: 'TCK-202',
          senderType: 'customer',
          senderName: 'Aarav Kulkarni',
          body: 'Would like to exchange the Monolith Boxy Tee M for an L before removing tags.',
          createdAt: daysAgoIso(1, 15),
        },
        {
          id: 'm3',
          ticketId: 'TCK-202',
          senderType: 'admin',
          senderName: 'THVIZN Studio Support',
          body: 'Confirmed — size L is set aside in stock. Scheduling reverse pickup shortly.',
          createdAt: daysAgoIso(0, 11),
        },
      ],
      createdAt: daysAgoIso(1, 15),
      updatedAt: daysAgoIso(0, 11),
    },
    {
      id: 'TCK-203',
      customerName: 'Pranav Joshi',
      customerEmail: 'pranav.j@example.in',
      subject: 'Restock ETA on Meridian Chalk Uniform Tee',
      category: 'Product Questions',
      priority: 'Low',
      status: 'Waiting for Customer',
      messages: [
        {
          id: 'm4',
          ticketId: 'TCK-203',
          senderType: 'customer',
          senderName: 'Pranav Joshi',
          body: 'When is the Meridian Chalk Uniform Tee returning in size M?',
          createdAt: daysAgoIso(3, 18),
        },
      ],
      createdAt: daysAgoIso(3, 18),
      updatedAt: daysAgoIso(3, 18),
    },
  ];

  const cms: HomepageCMSContent = {
    announcementMessages: [
      'NEW COLLECTION NOW AVAILABLE — DROP 04',
      'FREE EXPRESS SHIPPING ABOVE ₹1,999',
      'DISCOVER THE LATEST HEAVYWEIGHT DROP',
      '7-DAY EASY EXCHANGES ACROSS INDIA',
    ],
    heroEyebrow: 'Season 04 // Mumbai Studio',
    heroHeading: 'Cut for Volume. Built in Weight.',
    heroDescription:
      'Heavyweight 280 GSM jersey, 440 GSM French terry, and wide-leg utility bottoms in monochrome tones.',
    heroImage: '/images/editorial/hero-campaign.webp',
    heroPrimaryCtaText: 'Shop Now',
    heroPrimaryCtaLink: '/shop',
    heroSecondaryCtaText: 'Explore Collection',
    heroSecondaryCtaLink: '/collections?c=new-season',
    featuredEyebrow: 'Featured Capsule',
    featuredTitle: 'Monolith Archive // 04',
    featuredDescription:
      '440 GSM fleece hoodies, six-pocket ripstop cargos, and cropped duck canvas outerwear cut for daily layering.',
    featuredImage: '/images/editorial/featured-monolith.webp',
    featuredCtaText: 'Shop Collection',
    featuredCtaLink: '/collections?c=new-season',
    showNewArrivals: true,
    newArrivalsTitle: 'New Arrivals',
    showBestsellers: true,
    bestsellersTitle: 'Bestsellers',
    promoBannerEnabled: false,
    promoBannerText: 'Use code DROP15 for 15% off Season 04 orders above ₹2,499',
    promoBannerLink: '/collections?c=new-season',
  };

  const settings: StoreSettingsRecord = {
    storeName: 'THVIZN',
    storeEmail: 'support@thvizn.in',
    contactPhone: '+91 98200 41104',
    currency: 'INR',
    storeAddress: 'Unit 402, Raghuvanshi Estate, Lower Parel, Mumbai 400013, Maharashtra, India',
    freeShippingThreshold: 1999,
    standardShippingFee: 149,
    shippingPolicy:
      'Orders placed before 2:00 PM IST dispatch within 24–48 business hours from our Mumbai fulfillment studio. Free express shipping applies automatically on orders above ₹1,999; flat ₹149 shipping below threshold.',
    returnPolicy:
      'Unworn garments in original condition with intact swing tags are eligible for size exchange or refund within 7 days of delivery. First reverse pickup is complimentary.',
    privacyPolicy:
      'THVIZN collects only essential shipping, billing, and contact details required for order fulfillment.',
    termsPolicy:
      'All prices are listed in Indian Rupees (INR ₹) inclusive of GST. Seasonal capsule releases are produced in controlled runs.',
    socialInstagram: 'https://instagram.com',
    socialYouTube: 'https://youtube.com',
    socialTwitter: 'https://x.com',
    razorpayMode: 'DEMO',
    razorpayKeyIdPublic: 'rzp_test_demo_public_placeholder',
    shiprocketMode: 'DEMO',
    shiprocketPickupLocation: 'Mumbai Lower Parel Studio (Primary)',
  };

  return {
    products,
    variants,
    categories,
    collections,
    inventoryTransactions,
    customers,
    orders,
    payments,
    shipments,
    coupons,
    couponRedemptions: [
      {
        id: 'cr_1',
        couponId: 'cpn_drop15',
        couponCode: 'DROP15',
        orderId: 'THV-1041',
        customerId: 'cust_01',
        discountApplied: 885,
        redeemedAt: daysAgoIso(12, 10),
      },
      {
        id: 'cr_2',
        couponId: 'cpn_welcome10',
        couponCode: 'WELCOME10',
        orderId: 'THV-1042',
        customerId: 'cust_02',
        discountApplied: 360,
        redeemedAt: daysAgoIso(6, 13),
      },
      {
        id: 'cr_3',
        couponId: 'cpn_thvizn200',
        couponCode: 'THVIZN200',
        orderId: 'THV-1044',
        customerId: 'cust_04',
        discountApplied: 200,
        redeemedAt: daysAgoIso(0, 10),
      },
    ],
    supportTickets,
    returns,
    refunds,
    cms,
    settings,
    newsletterSubscribers: [
      { id: 'nl_1', email: 'aarav.k@example.in', subscribedAt: daysAgoIso(20), active: true },
      { id: 'nl_2', email: 'rhea.sengupta@example.in', subscribedAt: daysAgoIso(14), active: true },
      { id: 'nl_3', email: 'kabir.menon@example.in', subscribedAt: daysAgoIso(8), active: true },
    ],
    adminProfile: {
      id: 'adm_01',
      username: 'admin',
      displayName: 'THVIZN Studio Admin',
      email: 'admin@thvizn.in',
      role: 'super_admin',
      lastLoginAt: new Date().toISOString(),
    },
  };
}

export function loadDatabaseState(): StoreDatabaseState {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreDatabaseState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.variants)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }
  const seed = buildInitialSeedDatabase();
  saveDatabaseState(seed);
  return seed;
}

export function saveDatabaseState(state: StoreDatabaseState): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota overflow
  }
}
