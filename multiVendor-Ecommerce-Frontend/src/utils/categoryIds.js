const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

/**
 * Extracts an ID string from either a raw string ID or a populated object ({ _id, id }).
 * When `requireObjectIdForString` is true, plain display strings (e.g. "Perfumes") are ignored
 * so category display labels are never mistaken for database IDs.
 */
const extractRefId = (value, { requireObjectIdForString = false } = {}) => {
  if (!value) return null;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (requireObjectIdForString && !OBJECT_ID_REGEX.test(trimmed)) {
      return null;
    }
    return trimmed;
  }

  if (typeof value === 'object') {
    const nested = value._id ?? value.id ?? value.categoryId ?? value.subCategoryId ?? value.subcategoryId;
    if (typeof nested === 'string') {
      const trimmed = nested.trim();
      return trimmed || null;
    }
  }

  return null;
};

/**
 * Resolves `{ categoryId, subCategoryId }` from either ID strings (`categoryId`, `subCategoryId`)
 * or populated `{ _id, name }` objects (`category`, `subCategory`, `subcategory`).
 * Returns `null` for missing fields without guessing.
 */
export const getCategoryIds = (product) => {
  if (!product || typeof product !== 'object') {
    return { categoryId: null, subCategoryId: null };
  }

  const source = product.product && typeof product.product === 'object' ? product.product : product;

  const categoryId =
    extractRefId(source.categoryId) ||
    extractRefId(source.category, { requireObjectIdForString: true }) ||
    null;

  const subCategoryId =
    extractRefId(source.subCategoryId) ||
    extractRefId(source.subcategoryId) ||
    extractRefId(source.subCategory, { requireObjectIdForString: true }) ||
    extractRefId(source.subcategory, { requireObjectIdForString: true }) ||
    null;

  return { categoryId, subCategoryId };
};

export default getCategoryIds;
