# Luxury Ecommerce – Complete Role-wise API Reference

> Source: `Luxury-Ecommerce(2).zip` backend. Routes below are extracted from `app.js` and `src/routes/*.js`. Every path includes the `/api` mount prefix. Replace `:id`, `:productId`, `:categoryId`, etc. with actual IDs. This document distinguishes the Classic and Luxury public storefronts and groups authenticated APIs by role.

## Request conventions

- **Base path:** `/api` (use your deployed API host before this path).
- **JSON:** send `Content-Type: application/json` for JSON bodies.
- **Multipart:** send `multipart/form-data` for routes marked form-data/upload; let the client set the multipart boundary.
- **Authentication:** pass the bearer/session token expected by the corresponding auth middleware. `authStaff` routes are staff-protected; confirm which staff account types are permitted in the middleware.
- **Payload accuracy:** payload fields are written exactly when route comments document them. If the route does not declare a body schema, it is explicitly marked as controller/validation-defined instead of guessing.
- **Query strings:** only query filters visible in route comments are listed; controllers may support additional filters.


## Classic Website (Public Storefront) (10 endpoints)

These are the public, no-login catalogue routes used by the standard/classic website: general product listing/details, categories, subcategories and the admin-uploaded public store catalogue. The shared best-selling endpoint can be filtered with `type=classic` (listed in Shared Public Website APIs).

### category.route.js

#### `GET /api/categories`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/categories/home`

- **Access:** Public (no auth middleware on route)

- **Route note:** home page categories (keep above /categories/:id)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/categories/:id`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### product.route.js

#### `GET /api/products`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/products/featured`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/products/type/:type`

- **Access:** Public (no auth middleware on route)

- **Route note:** NEW: male | female | other

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/store/products`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/store/products/:id`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### subCategory.route.js

#### `GET /api/categories/:categoryId/subcategories`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/subcategories/:id`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.


## Luxury Website (Public Storefront) (10 endpoints)

These are the public, no-login Luxury storefront routes. The backend exposes a separate `/luxury/...` catalogue and advertising surface.

### luxury.route.js

#### `GET /api/luxury/home`

- **Access:** Public (no auth middleware on route)

- **Route note:** banners + categories + featured + best selling + new arrivals in one call

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/luxury/best-selling`

- **Access:** Public (no auth middleware on route)

- **Route note:** ?categoryId=&subCategoryId=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/luxury/featured`

- **Access:** Public (no auth middleware on route)

- **Route note:** ?categoryId=&subCategoryId=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/luxury/categories`

- **Access:** Public (no auth middleware on route)

- **Route note:** categories that have luxury products

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/luxury/categories/:categoryId/subcategories`

- **Access:** Public (no auth middleware on route)

- **Route note:** sub-categories that have luxury products

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/luxury/subcategories/:subCategoryId/products`

- **Access:** Public (no auth middleware on route)

- **Route note:** luxury products of one sub-category (all variants)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/luxury/products`

- **Access:** Public (no auth middleware on route)

- **Route note:** ?categoryId=&subCategoryId=&isFeatured=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/luxury/products/:id`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### luxuryAd.route.js

#### `GET /api/luxury/ads`

- **Access:** Public (no auth middleware on route)

- **Route note:** ?mediaType=image | video

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/luxury/ads/:id`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.


## Shared Public Website APIs (10 endpoints)

These public endpoints are shared across storefront experiences or are not limited to one storefront. For banners, use `type=classic` or `type=luxury`. Best-selling products accepts `type=classic|luxury`.

### banner.route.js

#### `GET /api/banners`

- **Access:** Public (no auth middleware on route)

- **Route note:** ?type=classic | luxury

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### influencer.route.js

#### `GET /api/influencers`

- **Access:** Public (no auth middleware on route)

- **Route note:** ?page&limit&country&state&city&search&maxCharge

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/influencers/:id`

- **Access:** Public (no auth middleware on route)

- **Route note:** with ALL his videos

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### influencerSale.route.js

#### `POST /api/influencers/track-click`

- **Access:** Public (no auth middleware on route)

- **Route note:** body: { code, productId, variantId?, visitorId? }

- **Body / payload:** body: { code, productId, variantId?, visitorId? }

### product.route.js

#### `GET /api/products/best-selling`

- **Access:** Public (no auth middleware on route)

- **Route note:** NEW: ?type=classic|luxury (must stay above /products/:id)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/products/:id`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### review.route.js

#### `GET /api/products/:productId/reviews`

- **Access:** Public (no auth middleware on route)

- **Route note:** ?page=1&limit=10&rating=5 -> summary + reviews

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### topProduct.route.js

#### `GET /api/top-products`

- **Access:** Public (no auth middleware on route)

- **Route note:** the top 25, in the order the admin chose

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### variant.route.js

#### `GET /api/products/:productId/variants`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/variants/:id`

- **Access:** Public (no auth middleware on route)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.


## User / Customer (47 endpoints)

Customer routes use `authUser` except registration/login/password recovery, which are public.

### address.route.js

#### `GET /api/user/addresses`

- **Access:** authUser

- **Route note:** default address first

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/user/addresses/:id`

- **Access:** authUser

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/user/addresses`

- **Access:** authUser

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/user/addresses/:id`

- **Access:** authUser

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/user/addresses/:id/default`

- **Access:** authUser

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/user/addresses/:id`

- **Access:** authUser

- **Route note:** soft delete

- **Body / payload:** No request body indicated by the route.

### cart.route.js

#### `GET /api/user/cart`

- **Access:** authUser

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/user/cart`

- **Access:** authUser

- **Route note:** body: { variantId, quantity? }  (quantity defaults to 1)

- **Body / payload:** body: { variantId, quantity? }  (quantity defaults to 1)

#### `PATCH /api/user/cart/:id`

- **Access:** authUser

- **Route note:** :id = cart item id, body: { quantity }

- **Body / payload:** body: { quantity }

#### `DELETE /api/user/cart/:id`

- **Access:** authUser

- **Body / payload:** No request body indicated by the route.

#### `DELETE /api/user/cart`

- **Access:** authUser

- **Body / payload:** No request body indicated by the route.

### order.route.js

#### `POST /api/user/orders/preview`

- **Access:** authUser

- **Route note:** the bill, nothing is saved (cart OR direct buy)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/user/orders`

- **Access:** authUser

- **Route note:** place the order (cart OR direct buy), paymentMethod: COD | ONLINE

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/user/orders`

- **Access:** authUser

- **Route note:** ?page=1&limit=10&status=placed

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/user/orders/:id`

- **Access:** authUser

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/user/orders/:id/verify-payment`

- **Access:** authUser

- **Route note:** after the Razorpay payment

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/user/orders/:id/pay`

- **Access:** authUser

- **Route note:** get the Razorpay details again for an unpaid order

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/user/orders/:id/payment-status`

- **Access:** authUser

- **Route note:** the app does not know what happened at the Razorpay screen: ask here

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/user/orders/:id/cancel`

- **Access:** authUser

- **Route note:** body: { itemId?, reason? }

- **Body / payload:** body: { itemId?, reason? }

### refund.route.js

#### `POST /api/user/orders/:id/items/:itemId/return`

- **Access:** authUser

- **Route note:** form-data: reason, description?, video

- **Body / payload:** form-data: reason, description?, video

#### `GET /api/user/refunds`

- **Access:** authUser

- **Route note:** ?status=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### review.route.js

#### `GET /api/user/products/:productId/review-status`

- **Access:** authUser

- **Route note:** { canReview, hasReviewed, review }

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/user/products/:productId/reviews`

- **Access:** authUser

- **Route note:** body: { rating: 1-5, comment? }

- **Body / payload:** body: { rating: 1-5, comment? }

#### `PATCH /api/user/reviews/:id`

- **Access:** authUser

- **Route note:** body: { rating?, comment? }

- **Body / payload:** body: { rating?, comment? }

#### `DELETE /api/user/reviews/:id`

- **Access:** authUser

- **Body / payload:** No request body indicated by the route.

### supportTicket.route.js

#### `POST /api/user/support-tickets`

- **Access:** authUser

- **Route note:** body: { subject, message, category?, orderId? }

- **Body / payload:** body: { subject, message, category?, orderId? }

#### `GET /api/user/support-tickets`

- **Access:** authUser

- **Route note:** ?status=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/user/support-tickets/:id`

- **Access:** authUser

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### transaction.route.js

#### `GET /api/user/transactions`

- **Access:** authUser

- **Route note:** ?type=payment|refund&status=success|failed&orderId=&from=&to=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/user/transactions/:id`

- **Access:** authUser

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### user.route.js

#### `POST /api/user/register`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/user/login`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/user/forgot-password`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/user/reset-password`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/user/my-profile`

- **Access:** authUser

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/user/update-my-profile`

- **Access:** authUser

- **Route note:** form-data: name, phone, profileImage

- **Body / payload:** form-data: name, phone, profileImage

#### `GET /api/user/kyc`

- **Access:** authUser

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/user/kyc`

- **Access:** authUser

- **Route note:** body: panNumber, panName, accountHolderName, accountNumber, ifscCode, bankName

- **Body / payload:** body: panNumber, panName, accountHolderName, accountNumber, ifscCode, bankName

### vendorOrder.route.js

#### `GET /api/user/orders/:id/sub-orders`

- **Access:** authUser

- **Route note:** products + status of every vendor's sub-order of one order

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/user/orders/:id/tracking`

- **Access:** authUser

- **Route note:** every vendor's shipment + timeline

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### wallet.route.js

#### `GET /api/user/wallet`

- **Access:** authUser

- **Route note:** ?type=commission&page=1

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/user/wallet/withdraw`

- **Access:** authUser

- **Route note:** body: { amount }

- **Body / payload:** body: { amount }

#### `GET /api/user/payouts`

- **Access:** authUser

- **Route note:** [PAYOUT HISTORY] ?status=&mode=&page=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### wishlist.route.js

#### `POST /api/user/wishlist`

- **Access:** authUser

- **Route note:** body: { productId } OR { variantId }

- **Body / payload:** body: { productId } OR { variantId }

#### `PATCH /api/user/wishlist/toggle`

- **Access:** authUser

- **Route note:** body: { productId } OR { variantId }  -> add if missing, remove if saved

- **Body / payload:** body: { productId } OR { variantId }  -> add if missing, remove if saved

#### `GET /api/user/wishlist`

- **Access:** authUser

- **Route note:** ?page=1&limit=10

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `DELETE /api/user/wishlist/:id`

- **Access:** authUser

- **Route note:** :id = wishlist item id

- **Body / payload:** No request body indicated by the route.


## Vendor (45 endpoints)

Vendor routes use `authVendor` except where noted. Vendor product/order operations are scoped by the backend to the authenticated vendor where implemented.

### category.route.js

#### `GET /api/vendor/categories`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### influencer.route.js

#### `GET /api/vendor/hire-influencers`

- **Access:** authVendor

- **Route note:** ?page&limit&state&city&search&platform=instagram|facebook|youtube&minFollowers&maxFollowers&minCharge&maxCharge&sort=followers_desc|followers_asc|charge_asc|charge_desc|newest

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### influencerSale.route.js

#### `GET /api/vendor/influencer-sales`

- **Access:** authVendor

- **Route note:** ?from=&to=&groupBy=&productId=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### luxury.route.js

#### `POST /api/vendor/products/:id/luxury-request`

- **Access:** authVendor

- **Route note:** body: { message? }

- **Body / payload:** body: { message? }

#### `DELETE /api/vendor/products/:id/luxury-request`

- **Access:** authVendor

- **Route note:** withdraw the request, or leave the luxury store

- **Body / payload:** No request body indicated by the route.

### order.route.js

#### `GET /api/vendor/orders`

- **Access:** authVendor

- **Route note:** ?status=placed

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/vendor/orders/:id`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/vendor/orders/:id/items/:itemId/status`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

### product.route.js

#### `GET /api/vendor/products`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/vendor/products/:id`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/vendor/products`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/vendor/products/:id`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/vendor/products/:id/submit`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/vendor/products/:id`

- **Access:** authVendor

- **Body / payload:** No request body indicated by the route.

### shipment.route.js

#### `PATCH /api/vendor/orders/:id/send-to-admin`

- **Access:** authVendor

- **Route note:** body: { itemIds: [] }

- **Body / payload:** body: { itemIds: [] }

#### `PATCH /api/vendor/orders/:id/already-in-warehouse`

- **Access:** authVendor

- **Route note:** body: { itemIds: [] }

- **Body / payload:** body: { itemIds: [] }

### subCategory.route.js

#### `GET /api/vendor/categories-subcategories/:categoryId`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### tender.route.js

#### `POST /api/vendor/tenders`

- **Access:** authVendor

- **Route note:** body: { influencerId, productIds: [], amount, message?, deliveryDays? }

- **Body / payload:** body: { influencerId, productIds: [], amount, message?, deliveryDays? }

#### `GET /api/vendor/tenders`

- **Access:** authVendor

- **Route note:** ?status=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/vendor/tenders/:id`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/vendor/tenders/:id/review`

- **Access:** authVendor

- **Route note:** body: { action: "complete" | "changes", note? }  complete = pays the influencer

- **Body / payload:** body: { action: "complete" | "changes", note? }  complete = pays the influencer

#### `PATCH /api/vendor/tenders/:id/cancel`

- **Access:** authVendor

- **Route note:** body: { reason? }

- **Body / payload:** body: { reason? }

### variant.route.js

#### `GET /api/vendor/products/:productId/variants`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/vendor/products/:productId/variants`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/vendor/variants/:id`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/vendor/variants/:id`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/vendor/variants/:id`

- **Access:** authVendor

- **Body / payload:** No request body indicated by the route.

### vendor.route.js

#### `POST /api/vendor/register`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/vendor/login`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/vendor/forgot-password`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/vendor/reset-password`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/vendor/my-profile`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/vendor/update-my-profile`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/vendor/kyc`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/vendor/kyc`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/update-vendor/kyc`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/vendor/dashboard/stats`

- **Access:** authVendor

- **Route note:** ?period=Today|7D|30D&b2bOnly=false

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/vendor/sales-analytics`

- **Access:** authVendor

- **Route note:** ?period=Today|7D|30D&b2bOnly=false

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### vendorOrder.route.js

#### `GET /api/vendor/vendor-orders`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/vendor/vendor-orders/:id`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/vendor/vendor-orders/:id/status`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/vendor/vendor-orders/:id/tracking`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/vendor/vendor-orders/:id/events`

- **Access:** authVendor

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

### wallet.route.js

#### `GET /api/vendor/wallet`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/vendor/payouts`

- **Access:** authVendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.


## Influencer (24 endpoints)

Influencer routes use `authInfluencer` except public influencer discovery endpoints, which are grouped under Shared Public Website APIs.

### influencer.route.js

#### `POST /api/influencer/register`

- **Access:** Public (no auth middleware on route)

- **Route note:** JSON. body: name, phone, email, password, preferredLanguage, socialLinks, followers?, country?, state?, city?  (KYC is sent later: POST /influencer/kyc)

- **Body / payload:** body: name, phone, email, password, preferredLanguage, socialLinks, followers?, country?, state?, city?  (KYC is sent later: POST /influencer/kyc)

#### `POST /api/influencer/login`

- **Access:** Public (no auth middleware on route)

- **Route note:** body: email, password, fcmToken?

- **Body / payload:** body: email, password, fcmToken?

#### `GET /api/influencer/my-profile`

- **Access:** authInfluencer

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/influencer/update-my-profile`

- **Access:** authInfluencer

- **Route note:** name, phone, preferredLanguage, country, state, city, chargePerVideo, followers: { instagram, facebook, youtube }, socialLinks: { instagram, facebook, youtube }

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/influencer/sync-youtube`

- **Access:** authInfluencer

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/influencer/kyc`

- **Access:** authInfluencer

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/influencer/kyc`

- **Access:** authInfluencer

- **Route note:** only after a rejection (or for an old account): panNumber, panName?, bank fields and/or upiId + files panImage?, aadharImage? (multipart/form-data)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/influencer/kyc/documents`

- **Access:** authInfluencer

- **Route note:** add / replace ONLY the PAN / Aadhar photo while the KYC is pending (multipart: panImage?, aadharImage?)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/influencer/videos`

- **Access:** authInfluencer

- **Route note:** my videos + total + max

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/influencer/videos`

- **Access:** authInfluencer

- **Route note:** body: { title?, url }

- **Body / payload:** body: { title?, url }

#### `PATCH /api/influencer/videos/:videoId`

- **Access:** authInfluencer

- **Route note:** body: { title?, url? }

- **Body / payload:** body: { title?, url? }

#### `DELETE /api/influencer/videos/:videoId`

- **Access:** authInfluencer

- **Body / payload:** No request body indicated by the route.

### influencerProduct.route.js

#### `GET /api/influencer/products`

- **Access:** authInfluencer

- **Route note:** ?page&limit&categoryId&subCategoryId&type&search&sponsored=true|false&minCommission=&sort=top|newest

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/influencer/products/:id`

- **Access:** authInfluencer

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### influencerSale.route.js

#### `GET /api/influencer/my-link`

- **Access:** authInfluencer

- **Route note:** his code (made on the first call)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/influencer/sales`

- **Access:** authInfluencer

- **Route note:** ?from=&to=&groupBy=product|variant&productId=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/influencer/commission-history`

- **Access:** authInfluencer

- **Route note:** ?status=pending|available|reversed&page=&limit=  -> totals, by product, every commission

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### tender.route.js

#### `GET /api/influencer/tenders`

- **Access:** authInfluencer

- **Route note:** ?status=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/influencer/tenders/:id`

- **Access:** authInfluencer

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/influencer/tenders/:id/respond`

- **Access:** authInfluencer

- **Route note:** body: { action: "accept" | "reject", reason? }

- **Body / payload:** body: { action: "accept" | "reject", reason? }

#### `POST /api/influencer/tenders/:id/reel`

- **Access:** authInfluencer

- **Route note:** body: { url, linkAdded: true, note? }

- **Body / payload:** body: { url, linkAdded: true, note? }

### wallet.route.js

#### `GET /api/influencer/wallet`

- **Access:** authInfluencer

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/influencer/wallet/withdraw`

- **Access:** authInfluencer

- **Route note:** body: { amount }

- **Body / payload:** body: { amount }

#### `GET /api/influencer/payouts`

- **Access:** authInfluencer

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.


## Admin / Staff (117 endpoints)

Admin routes use `authAdmin` unless the access line explicitly says `authStaff`.

### admin.route.js

#### `POST /api/admin/register`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/admin/login`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/admin/my-profile`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/update-my-profile`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/admin/change-password`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

### banner.route.js

#### `GET /api/admin/banners`

- **Access:** authAdmin

- **Route note:** ?type=&isActive=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/banners/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/admin/banners`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/admin/banners/:id`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/admin/banners/:id`

- **Access:** authAdmin

- **Body / payload:** No request body indicated by the route.

### category.route.js

#### `GET /api/admin/categories`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/categories/home`

- **Access:** authAdmin

- **Route note:** which categories are on the home page + how many of 14 are used

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/admin/categories/home/add`

- **Access:** authAdmin

- **Route note:** body: { categoryId } or { categoryIds: [...] }

- **Body / payload:** body: { categoryId } or { categoryIds: [...] }

#### `DELETE /api/admin/categories/home/:id`

- **Access:** authAdmin

- **Route note:** take a category off the home page

- **Body / payload:** No request body indicated by the route.

#### `GET /api/admin/categories/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/admin/categories`

- **Access:** authAdmin

- **Route note:** form-data: name, image, video? ...

- **Body / payload:** form-data: name, image, video? ...

#### `PATCH /api/admin/categories/:id`

- **Access:** authAdmin

- **Route note:** form-data: any field, image?, video?, removeVideo?

- **Body / payload:** form-data: any field, image?, video?, removeVideo?

#### `DELETE /api/admin/categories/:id`

- **Access:** authAdmin

- **Body / payload:** No request body indicated by the route.

### commission.route.js

#### `GET /api/admin/commission/summary`

- **Access:** authAdmin

- **Route note:** total, today, this month, daily (30 days), monthly (12 months)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/commission/history`

- **Access:** authAdmin

- **Route note:** ?page=&limit=&productId=&vendorId=&orderId=&status=&from=&to=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/commission/by-product`

- **Access:** authAdmin

- **Route note:** ?page=&limit=&vendorId=&from=&to=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### influencer.route.js

#### `GET /api/admin/influencer-kyc-requests`

- **Access:** authStaff

- **Route note:** KYC waiting for review

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/influencers`

- **Access:** authStaff

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/influencers/:id`

- **Access:** authStaff

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/influencers/:id/status`

- **Access:** authStaff

- **Route note:** { status: "approved" | "rejected", reason? }

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/admin/influencers/:id/kyc`

- **Access:** authStaff

- **Route note:** { status: "approved" | "rejected", rejectionReason? }

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

### influencerProduct.route.js

#### `GET /api/admin/products/:id/influencer-promotion`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/products/:id/influencer-promotion`

- **Access:** authAdmin

- **Route note:** body: { isSponsored?, sponsoredFrom?, sponsoredTill?, influencerCommissionPercent? }

- **Body / payload:** body: { isSponsored?, sponsoredFrom?, sponsoredTill?, influencerCommissionPercent? }

### influencerSale.route.js

#### `GET /api/admin/influencer-sales`

- **Access:** authStaff

- **Route note:** + ?influencerId=&vendorId=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### luxury.route.js

#### `GET /api/admin/luxury/products`

- **Access:** authAdmin

- **Route note:** ?luxuryStatus=requested (default) | approved | rejected

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/products/:id/luxury`

- **Access:** authAdmin

- **Route note:** body: { action: "approve" | "reject", commissionPercent?, note? }

- **Body / payload:** body: { action: "approve" | "reject", commissionPercent?, note? }

#### `PATCH /api/admin/products/:id/luxury/remove`

- **Access:** authAdmin

- **Route note:** body: { note? }

- **Body / payload:** body: { note? }

#### `PATCH /api/admin/products/:id/luxury/commission`

- **Access:** authAdmin

- **Route note:** body: { commissionPercent }

- **Body / payload:** body: { commissionPercent }

### luxuryAd.route.js

#### `GET /api/admin/luxury/ads`

- **Access:** authAdmin

- **Route note:** ?mediaType=&isActive=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/luxury/ads/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/admin/luxury/ads`

- **Access:** authAdmin

- **Route note:** form-data: title, subTitle?, description?, isActive?, media (image or video)

- **Body / payload:** form-data: title, subTitle?, description?, isActive?, media (image or video)

#### `PATCH /api/admin/luxury/ads/:id`

- **Access:** authAdmin

- **Route note:** form-data: any field, media? (replaces the old one)

- **Body / payload:** form-data: any field, media? (replaces the old one)

#### `DELETE /api/admin/luxury/ads/:id`

- **Access:** authAdmin

- **Body / payload:** No request body indicated by the route.

### order.route.js

#### `GET /api/admin/orders`

- **Access:** authAdmin

- **Route note:** ?status=&paymentStatus=&paymentMethod=&userId=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/orders/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/orders/:id/items/:itemId/status`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

### product.route.js

#### `GET /api/admin/own/products`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/own/products/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/products`

- **Access:** authAdmin

- **Route note:** ?vendor=<vendorId> also works

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/vendor-products`

- **Access:** authAdmin

- **Route note:** vendor-wise product counts

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/vendors/:vendorId/products`

- **Access:** authAdmin

- **Route note:** all products of one vendor

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/products/featured`

- **Access:** authAdmin

- **Route note:** must stay above /admin/products/:id

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/admin/products/featured`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/products/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/admin/products`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/admin/products/:id`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/admin/products/:id/submit`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/admin/products/:id/status`

- **Access:** authAdmin

- **Route note:** approve / reject / inactive

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/admin/products/:id/commission`

- **Access:** authAdmin

- **Route note:** change admin cut after approval

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/admin/products/:id`

- **Access:** authAdmin

- **Body / payload:** No request body indicated by the route.

### refund.route.js

#### `GET /api/admin/refunds`

- **Access:** authAdmin

- **Route note:** ?status=&orderId=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/refunds/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/refunds/:id/decision`

- **Access:** authAdmin

- **Route note:** body: { action: "approve" | "reject", note?, restock? }

- **Body / payload:** body: { action: "approve" | "reject", note?, restock? }

#### `POST /api/admin/refunds/:id/refund`

- **Access:** authAdmin

- **Route note:** COD: mark as paid by hand. ONLINE: retry the Razorpay refund

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/admin/orders/:id/refund-due`

- **Access:** authAdmin

- **Route note:** retry the refund of a cancelled paid order

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

### review.route.js

#### `GET /api/admin/reviews`

- **Access:** authAdmin

- **Route note:** ?page=&limit=&productId=&userId=&rating=&hasComment=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/reviews/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `DELETE /api/admin/delete-reviews/:id`

- **Access:** authAdmin

- **Route note:** moderation

- **Body / payload:** No request body indicated by the route.

### setting.route.js

#### `GET /api/admin/settings`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/settings`

- **Access:** authAdmin

- **Route note:** { influencerCouponPercent }

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

### shipment.route.js

#### `GET /api/admin/warehouse`

- **Access:** authAdmin

- **Route note:** ?stage=incoming (default) | ready  &page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/orders/:id/receive`

- **Access:** authAdmin

- **Route note:** body: { itemIds: [] }

- **Body / payload:** body: { itemIds: [] }

#### `POST /api/admin/shipments`

- **Access:** authAdmin

- **Route note:** body: { orderId, itemIds: [], courier, trackingId, trackingUrl?, package?: { weight, length, width, height } }

- **Body / payload:** body: { orderId, itemIds: [], courier, trackingId, trackingUrl?, package?: { weight, length, width, height } }

#### `GET /api/admin/shipments`

- **Access:** authAdmin

- **Route note:** ?status=&orderId=&trackingId=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/shipments/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/shipments/:id/status`

- **Access:** authAdmin

- **Route note:** body: { status, location?, note? }

- **Body / payload:** body: { status, location?, note? }

#### `POST /api/admin/shipments/:id/cancel`

- **Access:** authAdmin

- **Route note:** body: { reason }  (only before pickup)

- **Body / payload:** body: { reason }  (only before pickup)

### subAdmin.route.js

#### `POST /api/admin/create-subadmins`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/admin/subadmins`

- **Access:** authAdmin

- **Route note:** includes each subadmin's password

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/subadmins/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/update-subadmins/:id`

- **Access:** authAdmin

- **Route note:** body can contain a new password (admin reset)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/admin/delete-subadmins/:id`

- **Access:** authAdmin

- **Body / payload:** No request body indicated by the route.

### subCategory.route.js

#### `GET /api/admin/subcategories`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/categories/:categoryId/subcategories`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/subcategories/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/admin/subcategories`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/admin/subcategories/:id`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/admin/subcategories/:id`

- **Access:** authAdmin

- **Body / payload:** No request body indicated by the route.

### supportTicket.route.js

#### `GET /api/admin/support-tickets`

- **Access:** authAdmin

- **Route note:** ?status=&category=&search=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/support-tickets/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/support-tickets/:id/status`

- **Access:** authAdmin

- **Route note:** body: { status: "solved" | "rejected", rejectionReason?, resolutionNote? }

- **Body / payload:** body: { status: "solved" | "rejected", rejectionReason?, resolutionNote? }

### topProduct.route.js

#### `GET /api/admin/top-products`

- **Access:** authAdmin

- **Route note:** all 25 slots (empty ones too)

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PUT /api/admin/top-products`

- **Access:** authAdmin

- **Route note:** body: { products: [{ position: 1, productId: "..." }, ...] }

- **Body / payload:** body: { products: [{ position: 1, productId: "..." }, ...] }

### transaction.route.js

#### `GET /api/admin/transactions`

- **Access:** authAdmin

- **Route note:** same filters + ?userId=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/transactions/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

### user.route.js

#### `GET /api/admin/users`

- **Access:** authAdmin

- **Route note:** ?page=1&limit=10&isActive=true

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/user-kyc-requests`

- **Access:** authAdmin

- **Route note:** KYC waiting for review

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/users/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/users/:id/kyc`

- **Access:** authAdmin

- **Route note:** body: { status: "approved" | "rejected", rejectionReason? }

- **Body / payload:** body: { status: "approved" | "rejected", rejectionReason? }

### variant.route.js

#### `GET /api/admin/products/variants/:productId`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/admin/products/variants/:productId`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/admin/variants/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/variants/:id`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/admin/variants/:id`

- **Access:** authAdmin

- **Body / payload:** No request body indicated by the route.

### vendor.route.js

#### `GET /api/admin/vendors`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/kyc-requests`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/vendors/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/vendors/kyc/:id`

- **Access:** authAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

### vendorOrder.route.js

#### `GET /api/admin/vendor-orders`

- **Access:** authAdmin

- **Route note:** ?status=&vendorId=&orderId=&trackingId=&page=&limit=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/vendor-orders/:id`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/admin/vendor-orders/:id/status`

- **Access:** authAdmin

- **Route note:** body: { status, reason? | courier, trackingId, trackingUrl? }

- **Body / payload:** body: { status, reason? | courier, trackingId, trackingUrl? }

#### `PATCH /api/admin/vendor-orders/:id/tracking`

- **Access:** authAdmin

- **Route note:** body: { courier?, trackingId?, trackingUrl? }

- **Body / payload:** body: { courier?, trackingId?, trackingUrl? }

#### `POST /api/admin/vendor-orders/:id/events`

- **Access:** authAdmin

- **Route note:** body: { label, location?, note? }

- **Body / payload:** body: { label, location?, note? }

### wallet.route.js

#### `GET /api/admin/income`

- **Access:** authAdmin

- **Route note:** ?type=&status=&ownerType=&ownerId=&orderId=&page=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/income/summary`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `POST /api/admin/wallet/credit`

- **Access:** authAdmin

- **Route note:** body: { ownerType, ownerId, type, amount, note }

- **Body / payload:** body: { ownerType, ownerId, type, amount, note }

#### `PATCH /api/admin/withdrawals/:id`

- **Access:** authAdmin

- **Route note:** body: { action: "paid" | "rejected" }

- **Body / payload:** body: { action: "paid" | "rejected" }

#### `POST /api/admin/payouts/run`

- **Access:** authAdmin

- **Route note:** [AUTO PAYOUT] run the payout now

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/admin/payouts`

- **Access:** authAdmin

- **Route note:** [PAYOUT HISTORY] ?status=paid|processing|failed&mode=auto|manual&ownerType=&ownerId=&page=

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/admin/commission-rates`

- **Access:** authAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PUT /api/admin/commission-rates`

- **Access:** authAdmin

- **Route note:** body: { rates: [{ level, percent }] } (all levels at once)

- **Body / payload:** body: { rates: [{ level, percent }] } (all levels at once)

#### `PUT /api/admin/commission-rates/:level`

- **Access:** authAdmin

- **Route note:** body: { percent }

- **Body / payload:** body: { percent }


## Sub-admin (4 endpoints)

### subAdmin.route.js

#### `POST /api/subadmin/login`

- **Access:** Public (no auth middleware on route)

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `GET /api/subadmin/my-profile`

- **Access:** authSubAdmin

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/subadmin/update-my-profile`

- **Access:** authSubAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `PATCH /api/subadmin/change-password`

- **Access:** authSubAdmin

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.


## Shared Authenticated Notifications (7 endpoints)

One token-based notification API is shared by admin, sub-admin, user, vendor and influencer accounts through `authAny`.

### notification.route.js

#### `GET /api/notifications`

- **Access:** authAny

- **Route note:** ?page=1&limit=20&unread=true

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/notifications/unread-count`

- **Access:** authAny

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `PATCH /api/notifications/read-all`

- **Access:** authAny

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `POST /api/notifications/token`

- **Access:** authAny

- **Route note:** { fcmToken }

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/notifications/token`

- **Access:** authAny

- **Route note:** logout

- **Body / payload:** No request body indicated by the route.

#### `PATCH /api/notifications/:id/read`

- **Access:** authAny

- **Body / payload:** Request body is accepted by the controller, but the route declaration does not specify its fields. Check the named controller and its validation schema before sending; no payload fields are assumed here.

#### `DELETE /api/notifications/:id`

- **Access:** authAny

- **Body / payload:** No request body indicated by the route.


## Promoter (User account feature) (3 endpoints)

### promoter.route.js

#### `GET /api/user/promoter/overview`

- **Access:** authUser

- **Route note:** role, referral code + link, rates, wallet

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/user/promoter/network`

- **Access:** authUser

- **Route note:** downline counts: level 1, 2, 3

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.

#### `GET /api/user/promoter/income`

- **Access:** authUser

- **Route note:** ?page=1&limit=10  -> by product, by level, every commission

- **Parameters:** Path parameters are shown in the URL. Query parameters: see route note where present; otherwise none are documented on the route declaration.


## Application-level endpoints

These are declared directly in `app.js`, not in a role route file:

### `GET /`
- **Access:** Public
- **Purpose:** API health/root response (`API Running`).

### `POST /api/razorpay/webhook`
- **Access:** Public webhook entry point; authenticity is checked using the Razorpay signature in the controller.
- **Body:** Raw request bytes (`express.raw`), not JSON parsing.

### `GET /api/instagram/success`
- **Access:** Public temporary Instagram OAuth return page declared in `app.js`.
- **Purpose:** Displays the token/error values returned in URL query/hash. Treat as a temporary test helper, not a normal application API.


## Endpoint summary by role / website

| Section | Endpoint count |
|---|---:|

| Classic Website (Public Storefront) | 10 |

| Luxury Website (Public Storefront) | 10 |

| Shared Public Website APIs | 10 |

| User / Customer | 47 |

| Vendor | 45 |

| Influencer | 24 |

| Admin / Staff | 117 |

| Sub-admin | 4 |

| Shared Authenticated Notifications | 7 |

| Promoter (User account feature) | 3 |

| **Total route declarations in `src/routes/*.js`** | **277** |


### Website split at a glance

- **Classic website:** `/products`, `/categories`, `/subcategories`, `/store/products` and their public detail/list routes.
- **Luxury website:** `/luxury/home`, `/luxury/products`, `/luxury/categories`, `/luxury/featured`, `/luxury/best-selling`, `/luxury/ads` and related detail routes.
- **Both storefronts:** `/banners?type=classic|luxury` and `/products/best-selling?type=classic|luxury`. These are shared public endpoints, not separate route paths.


## Integration checks / important notes

- The exact route mount prefix is `/api`; the commented-out middleware that would have accepted calls without `/api` is disabled.

- The `app.js` file imports and mounts the route modules listed above. The route entries here are the declarations present in those mounted route files.

- Some POST/PATCH/PUT handlers have no request schema in their route declaration. For those, the document intentionally flags the need to verify the controller and validation file. Do not treat a guessed sample as a confirmed API contract.

- For upload endpoints, check `src/middlewares/upload.middleware.js` for exact field names, count and file constraints before integrating.

- The `authStaff` middleware is used for influencer management and influencer-sale reporting admin routes; do not assume it is identical to `authAdmin`.
