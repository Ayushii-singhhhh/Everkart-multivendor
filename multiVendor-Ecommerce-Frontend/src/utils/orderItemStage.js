// Shared deterministic stage resolvers for multi-vendor order line items.
// Strictly derived from API response fields (no localStorage or client-side fake state).

export const isItemAdminOwned = (item) => {
  if (!item) return false;
  if (item.vendor === 'admin' || item.isOwnProduct === true || item.product?.isOwnProduct === true) return true;
  if (item.product?.owner === 'admin' || item.product?.vendor === 'admin') return true;
  if (item.vendor?.companyName?.toLowerCase() === 'admin' || item.vendorName?.toLowerCase() === 'admin') return true;
  const hasVendor = item.vendor || item.vendorId || item.product?.vendor || item.product?.vendorId;
  return !hasVendor;
};

const extractWarehouseMeta = (item, order) => {
  const safeItem = item || {};
  const useOrderFallback =
    order &&
    safeItem !== order &&
    Array.isArray(order.items) &&
    order.items.length === 1;

  const whRaw =
    safeItem.warehouse ??
    safeItem.warehouseInfo ??
    safeItem.warehouseIntake ??
    safeItem.intake ??
    safeItem.hub ??
    safeItem.fulfillment ??
    (useOrderFallback ? order?.warehouse : undefined);

  const whObj = whRaw && typeof whRaw === 'object' ? whRaw : {};
  const whStr = typeof whRaw === 'string' ? whRaw.toLowerCase().trim() : '';

  const whStage = String(
    whObj.stage ||
      whObj.status ||
      whObj.state ||
      whObj.step ||
      whStr ||
      safeItem.warehouseStage ||
      safeItem.warehouseStatus ||
      safeItem.warehouseState ||
      safeItem.fulfillmentStatus ||
      safeItem.fulfillmentStage ||
      safeItem.fulfillmentType ||
      safeItem.intakeStatus ||
      safeItem.intakeStage ||
      safeItem.intakeType ||
      safeItem.warehouseAction ||
      ''
  )
    .toLowerCase()
    .trim();

  return { whRaw, whObj, whStr, whStage };
};

const hasDispatchedState = (item, order, whObj, whStage) => {
  const rawStatus = String(item?.status || '').toLowerCase().trim();
  const orderStatus = String(order?.status || order?.orderStatus || '').toLowerCase().trim();
  const dispatchedStatuses = ['dispatched', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'completed'];

  if (rawStatus === 'cancelled' || rawStatus === 'rejected' || rawStatus === 'failed') {
    return false;
  }

  return (
    dispatchedStatuses.includes(rawStatus) ||
    dispatchedStatuses.includes(whStage) ||
    dispatchedStatuses.includes(orderStatus) ||
    item?.dispatched === true ||
    item?.shipped === true ||
    order?.isDispatched === true ||
    Boolean(
      item?.shipmentId ||
        item?.shipment?.trackingId ||
        item?.dispatchedAt ||
        item?.shippedAt ||
        item?.deliveredAt ||
        whObj?.dispatchedAt ||
        order?.shipment?.trackingId
    )
  );
};

export const isOrderDispatched = (order) => {
  if (!order) return false;
  const orderStatus = String(order.status || order.orderStatus || '').toLowerCase().trim();
  const shipStatus = String(order.shipment?.status || '').toLowerCase().trim();
  if (['shipped', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered', 'completed'].includes(orderStatus)) {
    return true;
  }
  if (['picked_up', 'in_transit', 'out_for_delivery', 'dispatched', 'shipped', 'delivered'].includes(shipStatus)) {
    return true;
  }
  if (order.isDispatched || order.shipment?.trackingId) {
    return true;
  }
  const items = Array.isArray(order.items) ? order.items : [];
  const activeItems = items.filter((it) => String(it?.status || '').toLowerCase() !== 'cancelled');
  if (activeItems.length === 0) return false;
  return activeItems.every((it) => {
    const s = String(it?.status || '').toLowerCase().trim();
    return ['shipped', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered', 'completed'].includes(s);
  });
};

const extractVendorIntakeFlags = (item, order, warehouseLookup = {}) => {
  const rawStatus = String(item?.status || order?.status || 'placed').toLowerCase().trim();
  const { whRaw, whObj, whStage } = extractWarehouseMeta(item, order);
  const itemId = String(item?._id || item?.itemId || item?.id || '');
  const inReadyApi = Boolean(itemId && warehouseLookup?.readyIds?.has?.(itemId));
  const inIncomingApi = Boolean(itemId && warehouseLookup?.incomingIds?.has?.(itemId));

  const hasAlreadyInWarehouseFlag =
    rawStatus === 'in_warehouse' ||
    rawStatus === 'already_in_warehouse' ||
    item?.alreadyInWarehouse === true ||
    item?.isAlreadyInWarehouse === true ||
    whObj.alreadyInWarehouse === true ||
    whStage === 'already_in_warehouse' ||
    whStage === 'in_warehouse';

  const hasSentToAdminFlag =
    rawStatus === 'sent_to_admin' ||
    rawStatus === 'incoming' ||
    whStage === 'sent_to_admin' ||
    whStage === 'incoming' ||
    whStage === 'in_transit_to_admin' ||
    whStage === 'sent' ||
    item?.sentToAdmin === true ||
    item?.isSentToAdmin === true ||
    item?.sentToWarehouse === true ||
    whObj.sentToAdmin === true ||
    whObj.type === 'send_to_admin' ||
    whObj.mode === 'send_to_admin' ||
    Boolean(item?.sentToAdminAt || item?.sentAt || whObj.sentToAdminAt || whObj.sentAt);

  const hasExplicitReceivedFlag =
    rawStatus === 'received' ||
    rawStatus === 'received_at_warehouse' ||
    whStage === 'received' ||
    whStage === 'received_at_warehouse' ||
    whStage === 'received_at_admin' ||
    whStage === 'received_by_admin' ||
    whStage === 'verified' ||
    item?.receivedAtWarehouse === true ||
    item?.isReceivedAtWarehouse === true ||
    item?.warehouseReceived === true ||
    item?.receivedInWarehouse === true ||
    item?.received === true ||
    item?.isReceived === true ||
    item?.adminReceived === true ||
    item?.receivedByAdmin === true ||
    item?.receivedAtAdmin === true ||
    whObj.receivedAtWarehouse === true ||
    whObj.isReceivedAtWarehouse === true ||
    whObj.received === true ||
    whObj.isReceived === true ||
    whObj.adminReceived === true ||
    Boolean(
      item?.receivedAt ||
        whObj.receivedAt ||
        item?.receivedBy ||
        whObj.receivedBy ||
        item?.warehouseReceivedAt ||
        item?.receivedInWarehouseAt
    ) ||
    (whStage === 'ready' && hasSentToAdminFlag) ||
    (inReadyApi && !inIncomingApi && hasSentToAdminFlag);

  const hasInWarehouseState =
    hasAlreadyInWarehouseFlag ||
    rawStatus === 'warehouse' ||
    whRaw === true ||
    whStage === 'warehouse' ||
    whStage === 'at_warehouse' ||
    (whStage === 'ready' && !hasSentToAdminFlag) ||
    (inReadyApi && !inIncomingApi && !hasSentToAdminFlag) ||
    item?.inWarehouse === true ||
    item?.isInWarehouse === true ||
    whObj.inWarehouse === true ||
    whObj.type === 'already_in_warehouse' ||
    whObj.mode === 'already_in_warehouse';

  return {
    rawStatus,
    whObj,
    whStage,
    inIncomingApi,
    hasAlreadyInWarehouseFlag,
    hasSentToAdminFlag,
    hasExplicitReceivedFlag,
    hasInWarehouseState,
  };
};

/**
 * Vendor-side line item stage:
 * Returns: 'placed' | 'confirmed' | 'in_warehouse' | 'sent_to_admin' | 'received' | 'dispatched' | 'cancelled'
 */
export const getVendorItemStage = (item, order) => {
  const {
    rawStatus,
    whObj,
    whStage,
    hasAlreadyInWarehouseFlag,
    hasSentToAdminFlag,
    hasExplicitReceivedFlag,
    hasInWarehouseState,
  } = extractVendorIntakeFlags(item, order);

  if (['cancelled', 'rejected', 'failed'].includes(rawStatus)) {
    return 'cancelled';
  }

  if (hasDispatchedState(item, order, whObj, whStage)) {
    return 'dispatched';
  }

  if (hasExplicitReceivedFlag && !hasAlreadyInWarehouseFlag) {
    return 'received';
  }

  if (hasInWarehouseState) {
    return 'in_warehouse';
  }

  if (hasSentToAdminFlag) {
    return 'sent_to_admin';
  }

  if (rawStatus === 'confirmed') {
    return 'confirmed';
  }

  return 'placed';
};

/**
 * Admin-side line item stage:
 * Returns: 'admin_pending' | 'waiting_vendor' | 'in_warehouse' | 'incoming' | 'confirmed' | 'dispatched' | 'cancelled'
 * Note: Once a vendor item sent to admin is received at warehouse, it is confirmed and ready for dispatch.
 */
export const getAdminItemStage = (item, order, warehouseLookup = {}) => {
  const {
    rawStatus,
    whObj,
    whStage,
    inIncomingApi,
    hasAlreadyInWarehouseFlag,
    hasSentToAdminFlag,
    hasExplicitReceivedFlag,
    hasInWarehouseState,
  } = extractVendorIntakeFlags(item, order, warehouseLookup);

  if (['cancelled', 'rejected', 'failed'].includes(rawStatus)) {
    return 'cancelled';
  }

  if (hasDispatchedState(item, order, whObj, whStage)) {
    return 'dispatched';
  }

  if (isItemAdminOwned(item)) {
    if (
      rawStatus === 'confirmed' ||
      item?.adminConfirmed === true ||
      item?.isAdminConfirmed === true ||
      item?.confirmedByAdmin === true
    ) {
      return 'confirmed';
    }
    return 'admin_pending';
  }

  const receivedTs = item?.receivedAt || whObj.receivedAt;
  const confirmedAfterReceive =
    item?.confirmedAt &&
    receivedTs &&
    new Date(item.confirmedAt).getTime() > new Date(receivedTs).getTime();

  const isAdminConfirmed =
    item?.adminConfirmed === true ||
    item?.isAdminConfirmed === true ||
    item?.confirmedByAdmin === true ||
    String(item?.confirmedByRole || '').toLowerCase() === 'admin' ||
    whObj.adminConfirmed === true ||
    whObj.confirmedByAdmin === true ||
    whObj.confirmed === true ||
    whStage === 'admin_confirmed' ||
    whStage === 'confirmed' ||
    rawStatus === 'admin_confirmed' ||
    confirmedAfterReceive;

  if (isAdminConfirmed) {
    return 'confirmed';
  }

  // Once received at warehouse from vendor, mark directly as confirmed so combined dispatch unlocks
  if (hasExplicitReceivedFlag && !hasAlreadyInWarehouseFlag) {
    return 'confirmed';
  }

  if (hasInWarehouseState) {
    return 'in_warehouse';
  }

  if (hasSentToAdminFlag || inIncomingApi) {
    return 'incoming';
  }

  return 'waiting_vendor';
};
