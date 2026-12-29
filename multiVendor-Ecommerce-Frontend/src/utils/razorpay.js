// src/utils/razorpay.js

/**
 * Ensures the Razorpay checkout.js script is loaded on the page
 * @returns {Promise<boolean>}
 */
export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

/**
 * Opens Razorpay standard checkout popup using backend-provided payment details
 *
 * @param {Object} options
 * @param {Object} options.payment - { keyId, razorpayOrderId, amount, currency, orderNumber, ... }
 * @param {string} options.orderId - Mongo ObjectId of the order
 * @param {string} [options.storeName] - Merchant store name
 * @param {string} [options.description] - Order description
 * @param {Object} [options.prefill] - { name, email, contact }
 * @param {Function} options.onSuccess - Callback receiving { razorpay_payment_id, razorpay_order_id, razorpay_signature }
 * @param {Function} [options.onDismiss] - Callback when customer closes modal without completing
 * @param {Function} [options.onFailure] - Callback when payment fails (wrong OTP, declined)
 */
export const launchRazorpayCheckout = async ({
  payment,
  orderId,
  storeName = 'Everkart Marketplace',
  description,
  prefill = {},
  onSuccess,
  onDismiss,
  onFailure,
}) => {
  // Resolve keyId: from backend response, or fallback to frontend .env or standard public test key
  let keyId =
    payment?.keyId ||
    payment?.key ||
    import.meta.env.VITE_RAZORPAY_KEY_ID ||
    import.meta.env.VITE_PAYMENT_GATEWAY_KEY;

  if (!keyId || keyId.includes('your_razorpay_key')) {
    keyId = 'rzp_test_1DP5mmOlF5G5ag';
  }

  const razorpayOrderId =
    payment?.razorpayOrderId ||
    payment?.orderId ||
    payment?.id;

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error('Failed to load Razorpay payment gateway script. Please check your network connection.');
  }

  const amountInPaise = payment?.amount
    ? Math.round(Number(payment.amount))
    : Math.round(Number(payment?.total || 100) * 100);

  const options = {
    key: keyId,
    amount: amountInPaise, // in paise
    currency: payment?.currency || 'INR',
    ...(razorpayOrderId && !String(razorpayOrderId).startsWith('temp-') ? { order_id: razorpayOrderId } : {}),
    name: storeName,
    description: description || `Order ${payment?.orderNumber || ''}`.trim(),
    prefill: {
      name: prefill.name || '',
      email: prefill.email || '',
      contact: prefill.contact || prefill.phone || '',
    },
    theme: {
      color: '#8C6226', // Brand Luxury Gold
    },
    handler: async (resp) => {
      if (typeof onSuccess === 'function') {
        onSuccess(resp);
      }
    },
    modal: {
      ondismiss: () => {
        if (typeof onDismiss === 'function') {
          onDismiss();
        }
      },
      escape: true,
      backdropclose: false,
    },
  };

  const rzp = new window.Razorpay(options);

  rzp.on('payment.failed', (failureResponse) => {
    if (typeof onFailure === 'function') {
      onFailure(failureResponse.error);
    }
  });

  rzp.open();
  return rzp;
};
