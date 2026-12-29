// src/redux/api/apiEndpoints.js

export const API_ENDPOINTS = {
  // ============================================================================
  // 1. AUTHENTICATION & SESSIONS (User/Customer, Admin, Vendor, Influencer)
  // ============================================================================
  AUTH: {
    // Customer / User Auth
    USER: {
      REGISTER: '/api/user/register',
      LOGIN: '/api/user/login',
      MY_PROFILE: '/api/user/my-profile',
      UPDATE_MY_PROFILE: '/api/user/update-my-profile',
      FORGOT_PASSWORD: '/api/user/forgot-password',
      RESET_PASSWORD: '/api/user/reset-password',
      KYC: '/api/user/kyc',
    },

    // Admin Auth
    ADMIN: {
      LOGIN: '/api/admin/login',
      REGISTER: '/api/admin/register',
      MY_PROFILE: '/api/admin/my-profile',
      UPDATE_MY_PROFILE: '/api/admin/update-my-profile',
      CHANGE_PASSWORD: '/api/admin/change-password',
    },

    // Vendor Auth
    VENDOR: {
      REGISTER: '/api/vendor/register',
      LOGIN: '/api/vendor/login',
      MY_PROFILE: '/api/vendor/my-profile',
      UPDATE_MY_PROFILE: '/api/vendor/update-my-profile',
      FORGOT_PASSWORD: '/api/vendor/forgot-password',
      RESET_PASSWORD: '/api/vendor/reset-password',
    },

    // Influencer Auth
    INFLUENCER: {
      REGISTER: '/api/influencer/register',
      LOGIN: '/api/influencer/login',
      MY_PROFILE: '/api/influencer/my-profile',
      UPDATE_MY_PROFILE: '/api/influencer/update-my-profile',
    },

    // Sub-Admin Auth
    SUBADMIN: {
      LOGIN: '/api/subadmin/login',
      MY_PROFILE: '/api/subadmin/my-profile',
      UPDATE_MY_PROFILE: '/api/subadmin/update-my-profile',
      CHANGE_PASSWORD: '/api/subadmin/change-password',
    },

    // Top-level aliases for legacy compatibility
    LOGIN: '/api/user/login',
    LOGOUT: '/api/user/logout',
    REFRESH_TOKEN: '/api/user/refresh-token',
    ME: '/api/user/my-profile',
    FORGOT_PASSWORD: '/api/user/forgot-password',
  },

  // ============================================================================
  // 2. CUSTOMER & PUBLIC STOREFRONT (Catalog, Cart, Wishlist, Orders, Wallet)
  // ============================================================================
  CUSTOMER: {
    // Public Catalog
    CATEGORIES: '/api/categories',
    HOME_CATEGORIES: '/api/categories/home',
    CATEGORY_DETAIL: (id) => `/api/categories/${id}`,
    CATEGORY_SUBCATEGORIES: (id) => `/api/categories/${id}/subcategories`,
    SUBCATEGORY_DETAIL: (id) => `/api/subcategories/${id}`,
    PRODUCTS: '/api/products',
    PRODUCTS_BY_TYPE: (type) => `/api/products/type/${type}`,
    FEATURED_PRODUCTS: '/api/products/featured',
    BEST_SELLING_PRODUCTS: '/api/products/best-selling',
    TOP_PRODUCTS: '/api/top-products',
    PRODUCT_DETAIL: (id) => `/api/products/${id}`,
    PRODUCT_VARIANTS: (id) => `/api/products/${id}/variants`,
    VARIANT_DETAIL: (id) => `/api/variants/${id}`,
    STORE_PRODUCTS: '/api/store/products',
    STORE_PRODUCT_DETAIL: (id) => `/api/store/products/${id}`,
    BANNERS: '/api/banners',

    // User Addresses
    ADDRESSES: '/api/user/addresses',
    ADDRESS_DETAIL: (id) => `/api/user/addresses/${id}`,
    ADDRESS_DEFAULT: (id) => `/api/user/addresses/${id}/default`,

    // User Wishlist
    WISHLIST: '/api/user/wishlist',
    WISHLIST_TOGGLE: '/api/user/wishlist/toggle',
    WISHLIST_ITEM: (id) => `/api/user/wishlist/${id}`,

    // User Cart
    CART: '/api/user/cart',
    CART_ITEM: (id) => `/api/user/cart/${id}`,

    // User Orders (Checkout, Preview, COD, Online Razorpay)
    ORDERS_PREVIEW: '/api/user/orders/preview',
    ORDERS_APPLY_COUPON: '/api/user/orders/apply-coupon',
    ORDERS: '/api/user/orders',
    ORDER_DETAIL: (id) => `/api/user/orders/${id}`,
    ORDER_PAY: (id) => `/api/user/orders/${id}/pay`,
    ORDER_VERIFY_PAYMENT: (id) => `/api/user/orders/${id}/verify-payment`,
    ORDER_PAYMENT_STATUS: (id) => `/api/user/orders/${id}/payment-status`,
    ORDER_CANCEL: (id) => `/api/user/orders/${id}/cancel`,
    ORDER_ITEM_RETURN: (orderId, itemId) => `/api/user/orders/${orderId}/items/${itemId}/return`,
    ORDER_SUB_ORDERS: (id) => `/api/user/orders/${id}/sub-orders`,
    ORDER_TRACKING: (id) => `/api/user/orders/${id}/tracking`,
    REFUNDS: '/api/user/refunds',
    SUPPORT_TICKETS: '/api/user/support-tickets',
    SUPPORT_TICKET_DETAIL: (id) => `/api/user/support-tickets/${id}`,
    TRANSACTIONS: '/api/user/transactions',
    TRANSACTION_DETAIL: (id) => `/api/user/transactions/${id}`,

    // Product Reviews
    REVIEW_STATUS: (productId) => `/api/user/products/${productId}/review-status`,
    CREATE_REVIEW: (productId) => `/api/user/products/${productId}/reviews`,
    PRODUCT_REVIEWS: (productId) => `/api/products/${productId}/reviews`,
    UPDATE_REVIEW: (reviewId) => `/api/user/reviews/${reviewId}`,
    DELETE_REVIEW: (reviewId) => `/api/user/reviews/${reviewId}`,

    // Customer Wallet & Withdrawals
    WALLET: '/api/user/wallet',
    WALLET_WITHDRAW: '/api/user/wallet/withdraw',
    PAYOUTS: '/api/user/payouts',
    KYC: '/api/user/kyc',

    // Customer Promoter / Network
    PROMOTER_OVERVIEW: '/api/user/promoter/overview',
    PROMOTER_NETWORK: '/api/user/promoter/network',
    PROMOTER_INCOME: '/api/user/promoter/income',
    PROMOTER_COUPONS: '/api/user/promoter/coupons',
    PROMOTER_COUPON_SHARE: (id) => `/api/user/promoter/coupons/${id}/share`,

    // Customer Coupons
    COUPONS: '/api/user/coupons',

    // Public Influencers
    INFLUENCERS: '/api/influencers',
    INFLUENCER_DETAIL: (id) => `/api/influencers/${id}`,

    // Luxury Store Browsing (Public, no token)
    LUXURY_CATEGORIES: '/api/luxury/categories',
    LUXURY_SUBCATEGORIES: (categoryId) => `/api/luxury/categories/${categoryId}/subcategories`,
    LUXURY_PRODUCTS: '/api/luxury/products',
    LUXURY_SUBCATEGORY_PRODUCTS: (subCategoryId) => `/api/luxury/subcategories/${subCategoryId}/products`,
    LUXURY_PRODUCT_DETAIL: (id) => `/api/luxury/products/${id}`,
    LUXURY_ADS: '/api/luxury/ads',
    GIFT_PRODUCTS: '/api/products/gift-guide',

    // Legacy Aliases
    FOUNDERS_DROPS: '/customer/founders-drops',
    DISPUTES: '/customer/disputes',
    PROFILE: '/customer/profile',
  },

  // Luxury Store Dedicated Endpoints
  LUXURY: {
    HOME: '/api/luxury/home',
    BEST_SELLING: '/api/luxury/best-selling',
    FEATURED: '/api/luxury/featured',
    CATEGORIES: '/api/luxury/categories',
    CATEGORY_SUBCATEGORIES: (categoryId) => `/api/luxury/categories/${categoryId}/subcategories`,
    PRODUCTS: '/api/luxury/products',
    SUBCATEGORY_PRODUCTS: (subCategoryId) => `/api/luxury/subcategories/${subCategoryId}/products`,
    PRODUCT_DETAIL: (id) => `/api/luxury/products/${id}`,
    ADS: '/api/luxury/ads',
    AD_DETAIL: (id) => `/api/luxury/ads/${id}`,
    ADMIN_PRODUCTS: '/api/admin/luxury/products',
    ADMIN_DECISION: (id) => `/api/admin/products/${id}/luxury`,
    ADMIN_REMOVE: (id) => `/api/admin/products/${id}/luxury/remove`,
    ADMIN_COMMISSION: (id) => `/api/admin/products/${id}/luxury/commission`,
    ADMIN_FEATURED: '/api/admin/products/featured',
    VENDOR_REQUEST: (id) => `/api/vendor/products/${id}/luxury-request`,
  },

  // Cart alias for dedicated cart module
  CART: {
    GET: '/api/user/cart',
    ADD_ITEM: '/api/user/cart',
    UPDATE_ITEM: (id) => `/api/user/cart/${id}`,
    REMOVE_ITEM: (id) => `/api/user/cart/${id}`,
    CLEAR: '/api/user/cart',
    APPLY_COUPON: '/cart/coupon',
    CHECKOUT: '/api/user/orders',
    PREVIEW: '/api/user/orders/preview',
  },

  // Razorpay Online Payments & Orders
  PAYMENT: {
    PREVIEW: '/api/user/orders/preview',
    APPLY_COUPON: '/api/user/orders/apply-coupon',
    CREATE_ORDER: '/api/user/orders',
    VERIFY: (orderId) => `/api/user/orders/${orderId}/verify-payment`,
    STATUS: (orderId) => `/api/user/orders/${orderId}/payment-status`,
    PAY: (orderId) => `/api/user/orders/${orderId}/pay`,
    CANCEL: (orderId) => `/api/user/orders/${orderId}/cancel`,
  },

  // ============================================================================
  // 3. VENDOR PORTAL (Atelier, KYC, Products, Variants, Orders, Wallet)
  // ============================================================================
  VENDOR: {
    // Auth & Onboarding (Guide 5.1)
    LOGIN: '/api/vendor/login',
    REGISTER: '/api/vendor/register',
    FORGOT_PASSWORD: '/api/vendor/forgot-password',
    RESET_PASSWORD: '/api/vendor/reset-password',

    // Profile & Compliance KYC (Guide 5.2)
    PROFILE: '/api/vendor/my-profile',
    UPDATE_PROFILE: '/api/vendor/update-my-profile',
    KYC: '/api/vendor/kyc',
    UPDATE_KYC: '/api/update-vendor/kyc',

    // Categories & Subcategories Inspection (Guide 5.3)
    CATEGORIES: '/api/vendor/categories',
    SUBCATEGORIES: (categoryId) => `/api/vendor/categories-subcategories/${categoryId}`,

    // Vendor Products (Guide 5.4 & 8.3)
    PRODUCTS: '/api/vendor/products',
    PRODUCT_DETAIL: (id) => `/api/vendor/products/${id}`,
    PRODUCT_SUBMIT: (id) => `/api/vendor/products/${id}/submit`,
    LUXURY_REQUEST: (id) => `/api/vendor/products/${id}/luxury-request`,

    // Product Variants (Guide 5.5)
    PRODUCT_VARIANTS: (productId) => `/api/vendor/products/${productId}/variants`,
    VARIANT_DETAIL: (variantId) => `/api/vendor/variants/${variantId}`,

    // Vendor Orders & Fulfillment (Guide 5.6 & 5.7)
    ORDERS: '/api/vendor/orders',
    ORDER_DETAIL: (id) => `/api/vendor/orders/${id}`,
    UPDATE_ORDER_ITEM_STATUS: (orderId, itemId) =>
      `/api/vendor/orders/${orderId}/items/${itemId}/status`,
    ORDER_SEND_TO_ADMIN: (orderId) => `/api/vendor/orders/${orderId}/send-to-admin`,
    ORDER_ALREADY_IN_WAREHOUSE: (orderId) => `/api/vendor/orders/${orderId}/already-in-warehouse`,

    // Vendor Orders Tracking & Events (Guide 5.6)
    VENDOR_ORDERS: '/api/vendor/vendor-orders',
    VENDOR_ORDER_DETAIL: (id) => `/api/vendor/vendor-orders/${id}`,
    VENDOR_ORDER_STATUS: (id) => `/api/vendor/vendor-orders/${id}/status`,
    VENDOR_ORDER_TRACKING: (id) => `/api/vendor/vendor-orders/${id}/tracking`,
    VENDOR_ORDER_EVENTS: (id) => `/api/vendor/vendor-orders/${id}/events`,

    // Vendor Wallet (Guide 5.8)
    WALLET: '/api/vendor/wallet',
    PAYOUTS: '/api/vendor/payouts',

    // Vendor Dashboard Stats & Sales Analytics
    DASHBOARD_STATS: '/api/vendor/dashboard/stats',
    SALES_ANALYTICS: '/api/vendor/sales-analytics',

    // Vendor Coupons
    COUPONS: '/api/vendor/coupons',
    COUPON_SHARE: (id) => `/api/vendor/coupons/${id}/share`,

    // Vendor Tenders & Influencer Hiring
    HIRE_INFLUENCERS: '/api/vendor/hire-influencers',
    INFLUENCER_SALES: '/api/vendor/influencer-sales',
    TENDERS: '/api/vendor/tenders',
    TENDER_DETAIL: (id) => `/api/vendor/tenders/${id}`,
    TENDER_CANCEL: (id) => `/api/vendor/tenders/${id}/cancel`,
    TENDER_REVIEW: (id) => `/api/vendor/tenders/${id}/review`,
    // TODO: Connect Hire-by-Admin API when backend exposes explicit endpoint
    HIRE_BY_ADMIN: '/api/vendor/hire-by-admin',
  },

  // ============================================================================
  // 4. PROMOTER & INFLUENCER PORTALS
  // ============================================================================
  PROMOTER: {
    // Official backend promoter endpoints (uses user token)
    OVERVIEW: '/api/user/promoter/overview',
    NETWORK: '/api/user/promoter/network',
    INCOME: '/api/user/promoter/income',
    WALLET: '/api/user/wallet',
    WITHDRAW: '/api/user/wallet/withdraw',
    KYC: '/api/user/kyc',

    // Legacy compatibility aliases
    METRICS: '/api/user/promoter/overview',
    REFERRAL_LINKS: '/api/user/promoter/overview',
    GENERATE_LINK: '/api/user/promoter/overview',
    NETWORK_TREE: '/api/user/promoter/network',
    WALLETS: '/api/user/wallet',
    WITHDRAW_REQUEST: '/api/user/wallet/withdraw',
    REPORTS: '/api/user/promoter/income',
  },

  INFLUENCER: {
    // Official backend influencer endpoints (authInfluencer token)
    LOGIN: '/api/influencer/login',
    REGISTER: '/api/influencer/register',
    PROFILE: '/api/influencer/my-profile',
    UPDATE_PROFILE: '/api/influencer/update-my-profile',
    SYNC_YOUTUBE: '/api/influencer/sync-youtube',
    KYC: '/api/influencer/kyc',
    KYC_DOCUMENTS: '/api/influencer/kyc/documents',
    VIDEOS: '/api/influencer/videos',
    VIDEO_DETAIL: (videoId) => `/api/influencer/videos/${videoId}`,

    // Products & Commission Catalog
    PRODUCTS: '/api/products',
    PRODUCT_DETAIL: (id) => `/api/products/${id}`,
    INFLUENCER_PRODUCTS: '/api/influencer/products',
    INFLUENCER_PRODUCT_DETAIL: (id) => `/api/influencer/products/${id}`,

    // Commission History
    COMMISSION_HISTORY: '/api/influencer/commission-history',

    // Influencer Coupons
    COUPONS: '/api/influencer/coupons',
    COUPON_SHARE: (id) => `/api/influencer/coupons/${id}/share`,

    // Referral Link & Sales Report (oinfluence.md Section 7)
    MY_LINK: '/api/influencer/my-link',
    SALES: '/api/influencer/sales',
    TRACK_CLICK: '/api/influencers/track-click',

    // Vendor Reel Requests / Tenders (oinfluence.md Section 8)
    TENDERS: '/api/influencer/tenders',
    TENDER_DETAIL: (id) => `/api/influencer/tenders/${id}`,
    TENDER_RESPOND: (id) => `/api/influencer/tenders/${id}/respond`,
    TENDER_SUBMIT_REEL: (id) => `/api/influencer/tenders/${id}/reel`,

    // Wallet & Withdrawals (oinfluence.md Section 9)
    WALLET: '/api/influencer/wallet',
    WALLET_WITHDRAW: '/api/influencer/wallet/withdraw',
    PAYOUTS: '/api/influencer/payouts',

    // Shared Notifications (oinfluence.md Section 10)
    NOTIFICATIONS: '/api/notifications',
    NOTIFICATIONS_UNREAD_COUNT: '/api/notifications/unread-count',
    NOTIFICATIONS_READ_ALL: '/api/notifications/read-all',
    NOTIFICATION_READ: (id) => `/api/notifications/${id}/read`,
    NOTIFICATION_DELETE: (id) => `/api/notifications/${id}`,
    NOTIFICATION_TOKEN: '/api/notifications/token',

    // Legacy aliases
    RATE_CARD: '/api/influencer/my-profile',
    CAMPAIGNS: '/api/influencer/videos',
    CAMPAIGN_DETAIL: (id) => `/api/influencer/videos/${id}`,
    MEDIA_GALLERY: '/api/influencer/videos',
    AFFILIATE_STATS: '/api/influencer/my-profile',
  },

  // ============================================================================
  // 5. SUPER ADMIN CONTROL (All modules & workflows)
  // ============================================================================
  ADMIN: {
    // 01 - Admin Account & Authentication
    AUTH: {
      LOGIN: '/api/admin/login',
      MY_PROFILE: '/api/admin/my-profile',
      UPDATE_MY_PROFILE: '/api/admin/update-my-profile',
      CHANGE_PASSWORD: '/api/admin/change-password',
    },

    // 02 - Categories & Subcategories
    CATEGORIES: {
      LIST: '/api/admin/categories',
      HOME_LIST: '/api/admin/categories/home',
      HOME_ADD: '/api/admin/categories/home/add',
      HOME_REMOVE: (id) => `/api/admin/categories/home/${id}`,
      CREATE: '/api/admin/categories',
      DETAIL: (id) => `/api/admin/categories/${id}`,
      UPDATE: (id) => `/api/admin/categories/${id}`,
      DELETE: (id) => `/api/admin/categories/${id}`,
      SUBCATEGORIES: (id) => `/api/admin/categories/${id}/subcategories`,
    },
    SUBCATEGORIES: {
      LIST: '/api/admin/subcategories',
      CREATE: '/api/admin/subcategories',
      DETAIL: (id) => `/api/admin/subcategories/${id}`,
      UPDATE: (id) => `/api/admin/subcategories/${id}`,
      DELETE: (id) => `/api/admin/subcategories/${id}`,
    },

    // Catalog Management: Banners
    BANNERS: {
      LIST: '/api/admin/banners',
      PUBLIC_LIST: '/api/banners',
      CREATE: '/api/admin/banners',
      DETAIL: (id) => `/api/admin/banners/${id}`,
      UPDATE: (id) => `/api/admin/banners/${id}`,
      DELETE: (id) => `/api/admin/banners/${id}`,
    },

    // 03 - Products & Variants
    PRODUCTS: {
      LIST: '/api/admin/products',
      OWN_PRODUCTS: '/api/admin/own/products',
      OWN_PRODUCT_DETAIL: (id) => `/api/admin/own/products/${id}`,
      FEATURED: '/api/products/featured',
      ADMIN_FEATURED: '/api/admin/products/featured',
      CREATE: '/api/admin/products',
      DETAIL: (id) => `/api/admin/products/${id}`,
      UPDATE: (id) => `/api/admin/products/${id}`,
      DELETE: (id) => `/api/admin/products/${id}`,
      STATUS: (id) => `/api/admin/products/${id}/status`,
      COMMISSION: (id) => `/api/admin/products/${id}/commission`,
      INFLUENCER_PROMOTION: (id) => `/api/admin/products/${id}/influencer-promotion`,
      SUBMIT: (id) => `/api/admin/products/${id}/submit`,
      VARIANTS: (productId) => `/api/admin/products/variants/${productId}`,
      ADD_VARIANT: (productId) => `/api/admin/products/variants/${productId}`,
      VARIANT_DETAIL: (variantId) => `/api/admin/variants/${variantId}`,
      VARIANT_UPDATE: (variantId) => `/api/admin/variants/${variantId}`,
      VARIANT_DELETE: (variantId) => `/api/admin/variants/${variantId}`,
      VENDOR_PRODUCTS_COUNT: '/api/admin/products',
      VENDOR_PRODUCTS_LIST: '/api/admin/vendor-products',
    },

    // 03b - Luxury Moderation & Commission Settings
    LUXURY: {
      PRODUCTS: '/api/admin/luxury/products',
      DECISION: (id) => `/api/admin/products/${id}/luxury`,
      REMOVE: (id) => `/api/admin/products/${id}/luxury/remove`,
      COMMISSION: (id) => `/api/admin/products/${id}/luxury/commission`,
      FEATURED: '/api/admin/products/featured',
      ADS: '/api/admin/luxury/ads',
      AD_DETAIL: (id) => `/api/admin/luxury/ads/${id}`,
    },

    // 11 - Fulfilment & Orders
    ORDERS: {
      LIST: '/api/admin/orders',
      DETAIL: (orderId) => `/api/admin/orders/${orderId}`,
      ITEM_STATUS: (orderId, orderItemId) =>
        `/api/admin/orders/${orderId}/items/${orderItemId}/status`,
      RECEIVE: (orderId) => `/api/admin/orders/${orderId}/receive`,
    },

    // 11 / 18 - Warehouse
    WAREHOUSE: {
      LIST: '/api/admin/warehouse',
    },

    // 11 / 18 - Shipments
    SHIPMENTS: {
      LIST: '/api/admin/shipments',
      CREATE: '/api/admin/shipments',
      DETAIL: (id) => `/api/admin/shipments/${id}`,
      STATUS: (id) => `/api/admin/shipments/${id}/status`,
      CANCEL: (id) => `/api/admin/shipments/${id}/cancel`,
    },

    // 12 - Vendor-Orders (Admin view)
    VENDOR_ORDERS: {
      LIST: '/api/admin/vendor-orders',
      DETAIL: (id) => `/api/admin/vendor-orders/${id}`,
      TRACKING: (id) => `/api/admin/vendor-orders/${id}/tracking`,
      EVENTS: (id) => `/api/admin/vendor-orders/${id}/events`,
      STATUS: (id) => `/api/admin/vendor-orders/${id}/status`,
    },

    // 13 - Reviews Moderation
    REVIEWS: {
      LIST: '/api/admin/reviews',
      DETAIL: (id) => `/api/admin/reviews/${id}`,
      DELETE: (id) => `/api/admin/delete-reviews/${id}`,
    },

    // 14 - Admin Commission Reports
    COMMISSION_REPORTS: {
      SUMMARY: '/api/admin/commission/summary',
      HISTORY: '/api/admin/commission/history',
      BY_PRODUCT: '/api/admin/commission/by-product',
    },

    // 15 - Wallet, Withdrawals, Income & Commission Rates
    COMMISSIONS: {
      CREATE: '/api/commissions',
      LIST: '/api/commissions',
    },
    FINANCE: {
      COMMISSIONS: '/api/commissions',
      COMMISSION_RATES: '/api/admin/commission-rates',
      SET_COMMISSION_RATE: (level) => `/api/admin/commission-rates/${level}`,
      WALLET_CREDIT: '/api/admin/wallet/credit',
      INCOME: '/api/admin/income',
      INCOME_SUMMARY: '/api/admin/income/summary',
      WITHDRAWAL_STATUS: (id) => `/api/admin/withdrawals/${id}`,
      PAYOUTS_RUN: '/api/admin/payouts/run',
      PAYOUTS: '/api/admin/payouts',
    },

    // 15b - Refunds, Support Tickets, Settings, Top Products & Transactions
    REFUNDS: {
      LIST: '/api/admin/refunds',
      DETAIL: (id) => `/api/admin/refunds/${id}`,
      DECISION: (id) => `/api/admin/refunds/${id}/decision`,
      REFUND: (id) => `/api/admin/refunds/${id}/refund`,
      ORDER_REFUND_DUE: (id) => `/api/admin/orders/${id}/refund-due`,
    },
    SUPPORT_TICKETS: {
      LIST: '/api/admin/support-tickets',
      DETAIL: (id) => `/api/admin/support-tickets/${id}`,
      STATUS: (id) => `/api/admin/support-tickets/${id}/status`,
    },
    SETTINGS: {
      GET: '/api/admin/settings',
      UPDATE: '/api/admin/settings',
    },
    TOP_PRODUCTS: {
      GET: '/api/admin/top-products',
      UPDATE: '/api/admin/top-products',
    },
    TRANSACTIONS: {
      LIST: '/api/admin/transactions',
      DETAIL: (id) => `/api/admin/transactions/${id}`,
    },

    // 16 - Users & User KYC
    USERS: {
      LIST: '/api/admin/users',
      DETAIL: (id) => `/api/admin/users/${id}`,
      KYC_REQUESTS: '/api/admin/user-kyc-requests',
      REVIEW_KYC: (id) => `/api/admin/users/${id}/kyc`,
    },

    // 17 - Vendors & Vendor KYC
    VENDORS: {
      LIST: '/api/admin/vendors',
      DETAIL: (id) => `/api/admin/vendors/${id}`,
      PRODUCTS: (id) => `/api/admin/vendors/${id}/products`,
      KYC_REQUESTS: '/api/admin/kyc-requests',
      KYC_REVIEW: (id) => `/api/admin/vendors/kyc/${id}`,
      KYC_REVIEW_LEGACY: (id) => `/api/admin/vendors/${id}/kyc`,
    },

    // 18 - Influencers (Admin view)
    INFLUENCERS: {
      LIST: '/api/admin/influencers',
      DETAIL: (id) => `/api/admin/influencers/${id}`,
      STATUS: (id) => `/api/admin/influencers/${id}/status`,
      DELETE: (id) => `/api/admin/influencers/${id}`,
      KYC_REQUESTS: '/api/admin/influencer-kyc-requests',
      REVIEW_KYC: (id) => `/api/admin/influencers/${id}/kyc`,
      SALES: '/api/admin/influencer-sales',
    },

    // 19 - Sub-Admins Management (Sanviii backend routes)
    SUBADMINS: {
      LIST: '/api/admin/subadmins',
      CREATE: '/api/admin/create-subadmins',
      DETAIL: (id) => `/api/admin/subadmins/${id}`,
      UPDATE: (id) => `/api/admin/update-subadmins/${id}`,
      DELETE: (id) => `/api/admin/delete-subadmins/${id}`,
      DELETE_ALT: (id) => `/api/admin/subadmins/${id}`,
    },

    // 20 - Coupons Management
    COUPONS: {
      LIST: '/api/admin/coupons',
      CREATE: '/api/admin/coupons',
      UPDATE: (id) => `/api/admin/coupons/${id}`,
      USAGE: (id) => `/api/admin/coupons/${id}/usage`,
      SHARE: (id) => `/api/admin/coupons/${id}/share`,
    },

    // Backward Compatibility aliases
    MASTER_METRICS: '/admin/master-metrics',
    USER_UPDATE_ROLE: (id) => `/admin/users/${id}/role`,
    VENDOR_APPLICATIONS: '/admin/vendor-approvals',
    APPROVE_VENDOR: (id) => `/admin/vendor-approvals/${id}/approve`,
    REJECT_VENDOR: (id) => `/admin/vendor-approvals/${id}/reject`,
    PRODUCT_MASTER: '/admin/products',
    COMMISSION_CONFIG: '/admin/commission-engine',
    FINANCIAL_ESCROW: '/admin/financial/escrow-release',
    KILL_SWITCHES: '/admin/master-control/kill-switch',
  },
};

export default API_ENDPOINTS;
