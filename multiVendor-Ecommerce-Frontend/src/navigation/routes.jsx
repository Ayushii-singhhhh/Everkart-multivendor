// src/navigation/routes.jsx
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { USER_ROLES } from '../utils/constants';
import { useAppSelector } from '../hooks/reduxHooks';
import { getStoredAuth } from '../utils/authStorage';

// Layouts
import CustomerLayout from '../layouts/CustomerLayout';
import VendorLayout from '../layouts/VendorLayout';
import PromoterLayout from '../layouts/PromoterLayout';
import InfluencerLayout from '../layouts/InfluencerLayout';
import AdminLayout from '../layouts/AdminLayout';
import AuthLayout from '../layouts/AuthLayout';

// Route Guards & Unauthorized
import { ProtectedRoute } from './ProtectedRoute';
import Unauthorized from '../pages/Unauthorized';

/**
 * Keeps an authenticated influencer inside the Creator Studio dashboard
 * until they explicitly click Sign Out (prevents Back button returning to website or login).
 */
const InfluencerGuestOnly = ({ children }) => {
  const influencerSession = useAppSelector((state) => state.auth?.sessions?.influencer);
  const stored = getStoredAuth(USER_ROLES.INFLUENCER);
  const isLoggedIn = Boolean(
    (influencerSession?.token && influencerSession?.user) ||
      (stored?.token && stored?.user)
  );
  if (isLoggedIn) {
    return <Navigate to="/influencer/dashboard" replace />;
  }
  return children;
};

// Auth Pages
import Login from '../pages/auth/Login';
import ForgotPassword from '../pages/auth/ForgotPassword';
import AdminLogin from '../pages/auth/AdminLogin';
import SubAdminLogin from '../pages/auth/SubAdminLogin';
import VendorLogin from '../pages/auth/VendorLogin';
import InfluencerLogin from '../pages/auth/InfluencerLogin';
import InfluencerRegister from '../pages/auth/InfluencerRegister';

// Customer Pages
import Storefront from '../pages/customer/Storefront';
import LuxuryStore from '../pages/customer/LuxuryStore';
import LuxuryBags from '../pages/customer/LuxuryBags';
import ProductDetail from '../pages/customer/ProductDetail';
import FoundersDrop from '../pages/customer/FoundersDrop';
import Categories from '../pages/customer/Categories';
import Cart from '../pages/customer/Cart';
import Checkout from '../pages/customer/Checkout';
import Payment from '../pages/customer/Payment';
import RazorpayCheckout from '../pages/payment/RazorpayCheckout';
import Orders from '../pages/customer/Orders';
import ReturnsDisputes from '../pages/customer/ReturnsDisputes';
import Profile from '../pages/customer/Profile';
import Wishlist from '../pages/customer/Wishlist';
import GiftGuide from '../pages/customer/GiftGuide';
import MyCoupons from '../pages/customer/MyCoupons';
import PromoterCoupons from '../pages/customer/PromoterCoupons';

// Vendor Pages
import VendorDashboard from '../pages/vendor/Dashboard';
import ProfileCompliance from '../pages/vendor/ProfileCompliance';
import VendorProfile from '../pages/vendor/Profile';
import VendorKYC from '../pages/vendor/KYC';
import VendorSecurity from '../pages/vendor/Security';
import Inventory from '../pages/vendor/Inventory';
import VendorOrders from '../pages/vendor/Orders';
import MarketingSocial from '../pages/vendor/MarketingSocial';
import Settlements from '../pages/vendor/Settlements';
import Subscription from '../pages/vendor/Subscription';
import VendorNotifications from '../pages/vendor/Notifications';
import VendorInfluencers from '../pages/vendor/Influencers';
import VendorTenders from '../pages/vendor/VendorTenders';
import VendorCoupons from '../pages/vendor/Coupons';

// Promoter Pages
import PromoterDashboard from '../pages/promoter/Dashboard';
import ReferralLinks from '../pages/promoter/ReferralLinks';
import Network from '../pages/promoter/Network';
import Wallets from '../pages/promoter/Wallets';
import Reports from '../pages/promoter/Reports';

// Influencer Pages
import InfluencerLanding from '../pages/influencer/InfluencerLanding';
import InfluencerDashboard from '../pages/influencer/Dashboard';
import ProductMarketplace from '../pages/influencer/ProductMarketplace';
import AffiliateLinks from '../pages/influencer/AffiliateLinks';
import Campaigns from '../pages/influencer/Campaigns';
import InfluencerVideos from '../pages/influencer/InfluencerVideos';
import EarningsPayouts from '../pages/influencer/EarningsPayouts';
import InfluencerProfile from '../pages/influencer/Profile';
import Notifications from '../pages/influencer/Notifications';
import InfluencerPayment from '../pages/influencer/Payment';
import InfluencerKYC from '../pages/influencer/KYC';
import InfluencerSecurity from '../pages/influencer/Security';
import Settings from '../pages/influencer/Settings';
import HelpSupport from '../pages/influencer/HelpSupport';
import RateCard from '../pages/influencer/RateCard';
import MediaGallery from '../pages/influencer/MediaGallery';
import AffiliateDashboard from '../pages/influencer/AffiliateDashboard';
import InfluencerCoupons from '../pages/influencer/Coupons';

// Admin Pages - All 14 Modules
import MasterDashboard from '../pages/admin/MasterDashboard';
import AllVendors from '../pages/admin/vendors/AllVendors';
import ApproveKYC from '../pages/admin/vendors/ApproveKYC';
import ApproveVendorProducts from '../pages/admin/vendors/ApproveVendorProducts';
import AllPromoters from '../pages/admin/promoters/AllPromoters';
import ApprovePromoterPAN from '../pages/admin/promoters/ApprovePromoterPAN';
import AllInfluencers from '../pages/admin/influencers/AllInfluencers';
import ApprovedKycInfluencers from '../pages/admin/influencers/ApprovedKycInfluencers';
import AdminInfluencerVideos from '../pages/admin/influencers/AdminInfluencerVideos';
import AdminLuxuryAds from '../pages/admin/luxury/AdminLuxuryAds';
import AllUsers from '../pages/admin/users/AllUsers';
import SubAdminsManager from '../pages/admin/subadmins/SubAdminsManager';
import CategoriesManager from '../pages/admin/categories/CategoriesManager';
import SubcategoriesManager from '../pages/admin/subcategories/SubcategoriesManager';
import AdminProductsList from '../pages/admin/products/AdminProductsList';
import AdminProductDetails from '../pages/admin/products/AdminProductDetails';
import ProductVariantsManager from '../pages/admin/products/ProductVariantsManager';
import AdminBestSellers from '../pages/admin/products/AdminBestSellers';
import ThreeLevelIncome from '../pages/admin/income/ThreeLevelIncome';
import PayoutSettlement from '../pages/admin/payouts/PayoutSettlement';
import OrdersWorkflow from '../pages/admin/orders/OrdersWorkflow';
import ProductShipments from '../pages/admin/shipments/ProductShipments';
import AllOrdersConsolidated from '../pages/admin/orders/AllOrdersConsolidated';
import ReviewsModeration from '../pages/admin/reviews/ReviewsModeration';
import AdminCoupons from '../pages/admin/coupons/AdminCoupons';

// Legacy admin pages (if needed)
import UserManagement from '../pages/admin/UserManagement';
import VendorApprovals from '../pages/admin/VendorApprovals';
import ProductMaster from '../pages/admin/ProductMaster';
import CommissionEngine from '../pages/admin/CommissionEngine';
import FinancialOperations from '../pages/admin/FinancialOperations';
import MasterControl from '../pages/admin/MasterControl';

// Not Found
import NotFound from '../pages/NotFound';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Root lands directly on Customer Luxury Website */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<Storefront />} />
        <Route path="/storefront" element={<Navigate to="/" replace />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/founders-drop" element={<FoundersDrop />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/products" element={<Categories />} />
        <Route path="/cart" element={<Cart />} />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Payment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/razorpay"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <RazorpayCheckout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/razorpay"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <RazorpayCheckout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Orders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/returns"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <ReturnsDisputes />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/wishlist"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Wishlist />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coupons"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <MyCoupons />
            </ProtectedRoute>
          }
        />
        <Route
          path="/promoter-coupons"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <PromoterCoupons />
            </ProtectedRoute>
          }
        />
        {/* Luxury Storefront commented out */}
        {/* <Route path="/luxury-store" element={<LuxuryStore />} /> */}
        <Route path="/luxury-bags" element={<LuxuryBags />} />
        <Route path="/gift-guide" element={<GiftGuide />} />
      </Route>

      {/* Auth Routes */}
      <Route path="/auth" element={<AuthLayout />}>
        <Route index element={<Navigate to="/" state={{ openSignInModal: true }} replace />} />
        <Route path="login" element={<Navigate to="/" state={{ openSignInModal: true }} replace />} />
        <Route path="register" element={<Navigate to="/" state={{ openSignInModal: true }} replace />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="admin" element={<Navigate to="admin/login" replace />} />
        <Route path="admin/login" element={<AdminLogin />} />
        <Route path="subadmin" element={<Navigate to="subadmin/login" replace />} />
        <Route path="subadmin/login" element={<SubAdminLogin />} />
        <Route path="vendor" element={<Navigate to="vendor/login" replace />} />
        <Route path="vendor/login" element={<VendorLogin />} />
        <Route path="vendor/register" element={<VendorLogin />} />
        <Route path="vender" element={<Navigate to="vendor/login" replace />} />
        <Route path="vender/login" element={<VendorLogin />} />
        <Route path="vender/register" element={<VendorLogin />} />
        <Route path="promoter" element={<Navigate to="promoter/login" replace />} />
        <Route path="promoter/login" element={<Login defaultRole="PROMOTER" />} />
        <Route path="influencer" element={<Navigate to="/auth/influencer/login" replace />} />
        <Route
          path="influencer/login"
          element={
            <InfluencerGuestOnly>
              <InfluencerLogin />
            </InfluencerGuestOnly>
          }
        />
        <Route
          path="influencer/register"
          element={
            <InfluencerGuestOnly>
              <InfluencerRegister />
            </InfluencerGuestOnly>
          }
        />
      </Route>

      {/* Auth Direct Shortcuts */}
      <Route path="/login" element={<Navigate to="/" state={{ openSignInModal: true }} replace />} />
      <Route path="/register" element={<Navigate to="/" state={{ openSignInModal: true }} replace />} />
      <Route path="/signin" element={<Navigate to="/login" replace />} />
      <Route path="/signup" element={<Navigate to="/register" replace />} />

      {/* Direct role login shortcuts */}
      <Route path="/admin/login" element={<Navigate to="/auth/admin/login" replace />} />
      <Route path="/subadmin/login" element={<Navigate to="/auth/subadmin/login" replace />} />
      <Route path="/vendor/login" element={<VendorLogin />} />
      <Route path="/vendor/register" element={<VendorLogin />} />
      <Route path="/vender/login" element={<VendorLogin />} />
      <Route path="/vender/register" element={<VendorLogin />} />
      <Route path="/promoter/login" element={<Navigate to="/auth/promoter/login" replace />} />
      <Route
        path="/influencer/login"
        element={
          <InfluencerGuestOnly>
            <InfluencerLogin />
          </InfluencerGuestOnly>
        }
      />
      <Route
        path="/influencer/register"
        element={
          <InfluencerGuestOnly>
            <InfluencerRegister />
          </InfluencerGuestOnly>
        }
      />

      {/* Pillar 3: Legacy /customer routes redirect to clean root routes */}
      <Route path="/customer" element={<CustomerLayout />}>
        <Route index element={<Navigate to="/" replace />} />
        <Route path="storefront" element={<Navigate to="/" replace />} />
        <Route path="product/:id" element={<ProductDetail />} />
        <Route path="founders-drop" element={<FoundersDrop />} />
        <Route path="categories" element={<Categories />} />
        <Route path="products" element={<Categories />} />
        <Route path="cart" element={<Cart />} />
        <Route
          path="checkout"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="payment"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Payment />
            </ProtectedRoute>
          }
        />
        <Route
          path="payment/razorpay"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <RazorpayCheckout />
            </ProtectedRoute>
          }
        />
        <Route
          path="razorpay"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <RazorpayCheckout />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Orders />
            </ProtectedRoute>
          }
        />
        <Route
          path="returns"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <ReturnsDisputes />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="wishlist"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <Wishlist />
            </ProtectedRoute>
          }
        />
        <Route
          path="coupons"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <MyCoupons />
            </ProtectedRoute>
          }
        />
        <Route
          path="promoter-coupons"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER, USER_ROLES.USER]}>
              <PromoterCoupons />
            </ProtectedRoute>
          }
        />
        {/* <Route path="luxury-store" element={<LuxuryStore />} /> */}
        <Route path="luxury-bags" element={<LuxuryBags />} />
        <Route path="gift-guide" element={<GiftGuide />} />
      </Route>

      {/* Top-Level Shortcuts for Cart & Checkout */}
      <Route path="/cart" element={<Navigate to="/customer/cart" replace />} />
      <Route path="/checkout" element={<Navigate to="/customer/checkout" replace />} />
      <Route path="/payment" element={<Navigate to="/customer/payment" replace />} />
      <Route path="/orders" element={<Navigate to="/customer/orders" replace />} />
      <Route path="/returns" element={<Navigate to="/customer/returns" replace />} />
      <Route path="/profile" element={<Navigate to="/customer/profile" replace />} />
      <Route path="/wishlist" element={<Navigate to="/customer/wishlist" replace />} />

      {/* Global 403 Unauthorized Access */}
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Pillar 2: Vendor Routes inside Protected Layout */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.VENDOR]} />}>
        <Route path="/vendor" element={<VendorLayout />}>
          <Route index element={<Navigate to="/vendor/dashboard" replace />} />
          <Route path="dashboard" element={<VendorDashboard />} />
          <Route path="orders" element={<VendorOrders />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="payment" element={<Settlements />} />
          <Route path="settlements" element={<Navigate to="/vendor/payment" replace />} />
          <Route path="influencers" element={<VendorInfluencers />} />
          <Route path="tenders" element={<VendorTenders />} />
          <Route path="subscription" element={<Subscription />} />
          <Route path="profile" element={<VendorProfile />} />
          <Route path="kyc" element={<VendorKYC />} />
          <Route path="profile-compliance" element={<Navigate to="/vendor/kyc" replace />} />
          <Route path="notifications" element={<VendorNotifications />} />
          <Route path="security" element={<VendorSecurity />} />
          <Route path="coupons" element={<VendorCoupons />} />
          <Route path="marketing" element={<MarketingSocial />} />
        </Route>
      </Route>

      {/* Pillar 1: Promoter / Affiliate Routes inside Protected Layout */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.PROMOTER]} />}>
        <Route path="/promoter" element={<PromoterLayout />}>
          <Route index element={<Navigate to="/promoter/dashboard" replace />} />
          <Route path="dashboard" element={<PromoterDashboard />} />
          <Route path="referral-links" element={<ReferralLinks />} />
          <Route path="network" element={<Network />} />
          <Route path="wallets" element={<Wallets />} />
          <Route path="reports" element={<Reports />} />
        </Route>
      </Route>

      {/* Pillar 4A: Public Influencer Website / Creator Hub (shown first before login) */}
      <Route path="/influencer" element={<InfluencerLayout />}>
        <Route
          index
          element={
            <InfluencerGuestOnly>
              <InfluencerLanding />
            </InfluencerGuestOnly>
          }
        />
        <Route
          path="landing"
          element={
            <InfluencerGuestOnly>
              <InfluencerLanding />
            </InfluencerGuestOnly>
          }
        />
      </Route>

      {/* Pillar 4B: Protected Influencer / Creator Studio Dashboard & Subpages */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.INFLUENCER]} />}>
        <Route path="/influencer" element={<InfluencerLayout />}>
          <Route path="dashboard" element={<InfluencerDashboard />} />
          <Route path="marketplace" element={<ProductMarketplace />} />
          <Route path="links" element={<AffiliateLinks />} />
          <Route path="campaigns" element={<Campaigns />} />
          <Route path="videos" element={<InfluencerVideos />} />
          <Route path="payouts" element={<EarningsPayouts />} />
          <Route path="earnings" element={<Navigate to="payouts" replace />} />
          <Route path="wallet" element={<Navigate to="payouts" replace />} />
          <Route path="profile" element={<InfluencerProfile />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="kyc" element={<InfluencerKYC />} />
          <Route path="payment" element={<InfluencerPayment />} />
          <Route path="security" element={<InfluencerSecurity />} />
          <Route path="settings" element={<Settings />} />
          <Route path="coupons" element={<InfluencerCoupons />} />
          <Route path="support" element={<HelpSupport />} />
          {/* Legacy aliases */}
          <Route path="rate-card" element={<RateCard />} />
          <Route path="media-gallery" element={<InfluencerVideos />} />
          <Route path="affiliate-dashboard" element={<EarningsPayouts />} />
        </Route>
      </Route>

      {/* Pillar 5: Super Admin & Operations Routes inside Protected Layout */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.SUB_ADMIN]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<MasterDashboard />} />

          {/* Module 3: Vendors */}
          <Route path="vendors" element={<AllVendors />} />
          <Route path="vendors/kyc" element={<ApproveKYC />} />
          <Route path="vendors/products" element={<ApproveVendorProducts />} />
          <Route path="vendors/products/:id" element={<AdminProductDetails />} />

          {/* Module 4: Promoters */}
          <Route path="promoters" element={<AllPromoters />} />
          <Route path="promoters/pan" element={<ApprovePromoterPAN />} />

          {/* Module 5: Influencers (Collapsible Menu with Subpages) */}
          <Route path="influencers" element={<AllInfluencers />} />
          <Route path="influencers/all" element={<AllInfluencers />} />
          <Route path="influencers/kyc" element={<ApprovedKycInfluencers />} />
          <Route path="influencers/videos" element={<AdminInfluencerVideos />} />
          <Route path="luxury-ads" element={<AdminLuxuryAds />} />

          {/* Module 6: Users & Sub-Admins */}
          <Route path="users" element={<AllUsers />} />
          <Route path="subadmins" element={<SubAdminsManager />} />
          <Route path="sub-admins" element={<Navigate to="/admin/subadmins" replace />} />

          {/* Module 7: Category */}
          <Route path="categories" element={<CategoriesManager />} />

          {/* Module 8: Subcategory */}
          <Route path="subcategories" element={<SubcategoriesManager />} />

          {/* Module 9: Products & Variants */}
          <Route path="products" element={<AdminProductsList />} />
          <Route path="products/best-sellers" element={<AdminBestSellers />} />
          <Route path="products/:id" element={<AdminProductDetails />} />
          <Route path="products/variants" element={<ProductVariantsManager />} />

          {/* Module 10: Income Distribution */}
          <Route path="income-distribution" element={<ThreeLevelIncome />} />

          {/* Module 11: Payout / Settlement */}
          <Route path="payouts" element={<PayoutSettlement />} />
          <Route path="settlements" element={<PayoutSettlement />} />

          {/* Module 12: Orders Workflow */}
          <Route path="orders" element={<OrdersWorkflow />} />

          {/* Module 13: Product Shipment Section */}
          <Route path="shipments" element={<ProductShipments />} />

          {/* Module 14: All Orders (Redirect to canonical Orders pipeline) */}
          <Route path="all-orders" element={<Navigate to="/admin/orders" replace />} />

          {/* Module 15: Customer Reviews Moderation */}
          <Route path="reviews" element={<ReviewsModeration />} />

          {/* Module 16: Coupon Management */}
          <Route path="coupons" element={<AdminCoupons />} />

          {/* Legacy aliases */}
          <Route path="vendor-approvals" element={<Navigate to="vendors/kyc" replace />} />
          <Route path="commission-engine" element={<Navigate to="income-distribution" replace />} />
          <Route path="financial-operations" element={<Navigate to="payouts" replace />} />
          <Route path="master-control" element={<Navigate to="dashboard" replace />} />
        </Route>
      </Route>

      {/* Case-insensitive capital letter redirects */}
      <Route path="/Admin/*" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/Vendor/*" element={<Navigate to="/vendor/dashboard" replace />} />
      <Route path="/Vender/*" element={<Navigate to="/vendor/dashboard" replace />} />
      <Route path="/Influencer/*" element={<Navigate to="/influencer" replace />} />
      <Route path="/Promoter/*" element={<Navigate to="/promoter/dashboard" replace />} />

      {/* 404 Fallback */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
