// src/pages/admin/products/ProductVariantsManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import { Link } from 'react-router-dom';
import {
  fetchAdminProducts,
  fetchProductVariants,
  addProductVariantThunk,
  updateProductVariantThunk,
  deleteProductVariantThunk,
} from '../../../redux/admin/adminApi';
import { formatCurrency } from '../../../utils/formatters';
import { toast } from '../../../context/ToastContext';
import { getOwnVariantImages } from '../../../utils/productImage';
import VariantImageUploader from '../../../components/common/VariantImageUploader';
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  CheckCircle2,
  ChevronRight,
  Edit2,
  Filter,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

// Presets for quick variant configuration
const ALL_WEIGHT_UNITS = [
  'UK Size',
  'EU Size',
  'US Size',
  'Size',
  'Waist',
  'ml',
  'liter',
  'carat',
  'karat',
  'g',
  'kg',
  'mg',
  'oz',
  'cm',
  'inch',
  'mm',
  'piece',
  'pair',
  'set',
];

const VARIANT_CATEGORY_PRESETS = [
  { label: '👟 Shoes', unit: 'UK Size', defaultSize: 'UK 7', defaultColor: 'Brown', defaultValue: 7 },
  { label: '👕 Clothes', unit: 'Size', defaultSize: 'M', defaultColor: 'Black', defaultValue: 1 },
  { label: '✨ Perfume', unit: 'ml', defaultSize: '100ml', defaultColor: 'Amber', defaultValue: 100 },
  { label: '💎 Jewellery', unit: 'carat', defaultSize: '22K', defaultColor: 'Gold', defaultValue: 22 },
  { label: '⚖️ Weight', unit: 'g', defaultSize: '500g', defaultColor: 'Natural', defaultValue: 500 },
  { label: '📦 Piece', unit: 'piece', defaultSize: 'Standard', defaultColor: 'Classic', defaultValue: 1 },
];

export const ProductVariantsManager = () => {
  const dispatch = useAppDispatch();
  const rawVariants = useAppSelector((state) => state.admin?.productVariants || []);
  const rawProducts = useAppSelector((state) => state.admin?.products || []);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductFilter, setSelectedProductFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVariant, setEditingVariant] = useState(null);
  const [deletingVariant, setDeletingVariant] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    productId: '',
    value: 50,
    weightUnit: 'ml',
    size: '50ml',
    color: 'Silver',
    mrp: 5000,
    discountType: 'percentage',
    discountValue: 0,
    stock: 25,
    image: '',
  });
  const [formImageFiles, setFormImageFiles] = useState([]);
  const [formExistingImages, setFormExistingImages] = useState([]);
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const prods = await dispatch(fetchAdminProducts()).unwrap();
      const firstProdId = prods?.[0]?._id || prods?.[0]?.id;
      if (firstProdId) {
        await dispatch(fetchProductVariants(firstProdId)).unwrap();
      }
    } catch (err) {
      console.warn('Could not load products/variants:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // When selected product filter changes, fetch variants for that product
  const handleProductFilterChange = async (prodId) => {
    setSelectedProductFilter(prodId);
    if (prodId !== 'ALL') {
      try {
        await dispatch(fetchProductVariants(prodId)).unwrap();
      } catch (err) {
        // Fallback
      }
    }
  };

  // Normalized products for selection
  const normalizedProducts = rawProducts.map((p) => ({
    id: p._id || p.id,
    name: p.name || p.title || 'Luxury Product',
  }));

  // Normalized variants
  const normalizedVariants = rawVariants.map((v) => {
    const id = v._id || v.id || `VAR-${Math.random().toString().slice(2, 6)}`;
    const productId = v.productId?._id || v.productId || v.product || '';
    const productName =
      v.productName ||
      normalizedProducts.find((p) => p.id === productId)?.name ||
      'Luxury Master Item';
    const sku = v.sku || `${productName.slice(0, 3).toUpperCase()}-${v.attributes?.size || 'STD'}-${id.slice(-4)}`;
    const size = v.attributes?.size || v.size || `${v.value || 50}${v.weightUnit || 'ml'}`;
    const color = v.attributes?.color || v.color || 'Standard';
    const mrp = Number(v.mrp || v.price || 0);
    const stock = Number(v.stock || 0);
    const status = stock > 0 ? 'In Stock' : 'Out of Stock';
    const ownImages = getOwnVariantImages(v);

    return {
      ...v,
      id,
      productId,
      productName,
      sku,
      size,
      color,
      mrp,
      stock,
      status,
      ownImages,
      thumbnail: ownImages[0] || '',
    };
  });

  // Filtered variants
  const filteredVariants = useMemo(() => {
    return normalizedVariants.filter((v) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        v.productName.toLowerCase().includes(q) ||
        v.sku.toLowerCase().includes(q) ||
        v.size.toLowerCase().includes(q) ||
        v.color.toLowerCase().includes(q);

      const matchesProduct =
        selectedProductFilter === 'ALL' || v.productId === selectedProductFilter;

      const matchesStatus =
        statusFilter === 'ALL' || v.status === statusFilter;

      return matchesSearch && matchesProduct && matchesStatus;
    });
  }, [normalizedVariants, searchQuery, selectedProductFilter, statusFilter]);

  // Open Add
  const handleOpenAdd = () => {
    setFormError('');
    setFormImageFiles([]);
    setFormExistingImages([]);
    const defaultProduct = normalizedProducts[0];
    setFormData({
      productId: defaultProduct ? defaultProduct.id : '',
      value: 50,
      weightUnit: 'ml',
      size: '50ml',
      color: 'Silver',
      mrp: 5000,
      discountType: 'percentage',
      discountValue: 0,
      stock: 25,
      image: '',
    });
    setShowAddModal(true);
  };

  // Open Edit
  const handleOpenEdit = (v) => {
    setFormError('');
    setFormImageFiles([]);
    setFormExistingImages(getOwnVariantImages(v));
    setEditingVariant(v);
    setFormData({
      productId: v.productId,
      value: v.value || 50,
      weightUnit: v.weightUnit || 'ml',
      size: v.size,
      color: v.color,
      mrp: v.mrp,
      discountType: v.discountType || 'percentage',
      discountValue: v.discountValue || 0,
      stock: v.stock,
      image: v.image || '',
    });
  };

  // Submit Add
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!formData.productId) {
      setFormError('Please select a parent product.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      // Conforming to api_documentation.md: POST /api/variants
      let payload;
      const sku = `${formData.size || 'STD'}-${formData.color || 'CLR'}`.toUpperCase();
      if (formImageFiles.length > 0) {
        payload = new FormData();
        payload.append('productId', formData.productId);
        payload.append('sku', sku);
        payload.append('color', formData.color);
        payload.append('size', formData.size);
        payload.append('price', formData.mrp);
        payload.append('mrp', formData.mrp);
        payload.append('stock', formData.stock);
        payload.append('value', formData.value);
        payload.append('weightUnit', formData.weightUnit);
        payload.append('attributes', JSON.stringify({ size: formData.size, color: formData.color }));
        formImageFiles.forEach((file) => payload.append('images', file));
      } else {
        payload = {
          productId: formData.productId,
          sku,
          color: formData.color,
          size: formData.size,
          price: Number(formData.mrp),
          mrp: Number(formData.mrp),
          stock: Number(formData.stock),
          value: formData.value,
          weightUnit: formData.weightUnit,
          discountType: formData.discountType,
          discountValue: formData.discountValue,
          attributes: { size: formData.size, color: formData.color },
        };
      }

      await dispatch(
        addProductVariantThunk({
          productId: formData.productId,
          data: payload,
        })
      ).unwrap();

      toast.success('Product variant added successfully.');
      setFormImageFiles([]);
      setShowAddModal(false);
      await dispatch(fetchProductVariants(formData.productId)).unwrap();
    } catch (err) {
      toast.error(err.message || 'Failed to add variant.');
      setFormError(err.message || 'Failed to add variant.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Edit (Stock + Variant Images update)
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');

    try {
      const payload = new FormData();
      payload.append('stock', formData.stock);
      formImageFiles.forEach((file) => payload.append('images', file));

      await dispatch(
        updateProductVariantThunk({
          variantId: editingVariant.id,
          data: payload,
        })
      ).unwrap();

      toast.success('Variant updated successfully.');
      setFormImageFiles([]);
      setEditingVariant(null);
      if (editingVariant.productId) {
        await dispatch(fetchProductVariants(editingVariant.productId)).unwrap();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update variant.');
      setFormError(err.message || 'Update failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deletingVariant) return;
    try {
      await dispatch(deleteProductVariantThunk(deletingVariant.id)).unwrap();
      toast.success('Variant deleted successfully.');
      setDeletingVariant(null);
      if (deletingVariant.productId) {
        await dispatch(fetchProductVariants(deletingVariant.productId)).unwrap();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete variant.');
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">SKU Specifications</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Product Variants Master
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Manage granular product configurations, dimension tolerances, metal carats, and stock allocations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-2xs inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0A1128]' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/admin/products"
            className="text-xs font-semibold text-[#0A1128] hover:underline inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Products</span>
          </Link>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black text-white border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Variant</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by SKU, item name, or attribute value..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/40"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedProductFilter}
            onChange={(e) => handleProductFilterChange(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer max-w-[200px] truncate"
          >
            <option value="ALL">All Parent Products</option>
            {normalizedProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Stock Statuses</option>
            <option value="In Stock">In Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Variants Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs font-sans">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Variant SKU</th>
                <th className="py-3 px-4">Master Product</th>
                <th className="py-3 px-4">Attributes (Size / Color)</th>
                <th className="py-3 px-4 text-right">MSRP</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4">Availability</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredVariants.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center">
                    <div className="max-w-xs mx-auto text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                        <Layers className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">No variants found</p>
                      <p className="text-xs text-slate-400">
                        Select a product above or click "Add Variant" to create dimension configurations.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenAdd}
                        className="px-4 py-2 bg-[#FF5A00] text-white rounded-xl text-xs font-semibold hover:bg-black"
                      >
                        Add Variant
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredVariants.map((v) => (
                  <tr key={v.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      <div className="flex items-center gap-2.5">
                        {v.thumbnail ? (
                          <img
                            src={v.thumbnail}
                            alt={v.sku}
                            className="w-9 h-9 rounded-lg object-cover border border-stone-200 shrink-0 bg-stone-50"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg border border-dashed border-stone-200 bg-stone-50 flex items-center justify-center text-slate-300 shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                        )}
                        <span>{v.sku}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {v.productName}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-mono text-[11px] font-semibold">
                          {v.size}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-semibold">
                          {v.color}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                      {formatCurrency(v.mrp)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-700 tabular-nums">
                      {v.stock}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          v.stock > 0
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(v)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors"
                          title="Edit Variant Stock"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingVariant(v)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Variant"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Variant Modal */}
      {showAddModal && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 p-5 pb-3.5 shrink-0 bg-white">
              <h3 className="font-bold text-slate-900 text-base">Add Product Variant</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 mx-5 mt-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2 shrink-0">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form id="variant-add-form" onSubmit={handleAddSubmit} className="p-5 space-y-4 text-xs font-sans overflow-y-auto flex-1">
              {/* Category Quick Presets */}
              <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wide">
                    Category Quick Presets
                  </span>
                  <span className="text-[10px] text-amber-700">1-click fill</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {VARIANT_CATEGORY_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          weightUnit: preset.unit,
                          size: preset.defaultSize,
                          color: preset.defaultColor,
                          value: preset.defaultValue,
                        }));
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-amber-100/60 border border-amber-300 rounded-lg text-[11px] font-semibold text-slate-800 transition-colors cursor-pointer shadow-2xs"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Parent Master Product <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.productId}
                  onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  required
                >
                  <option value="">Select a Product</option>
                  {normalizedProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Metric Value & Unit
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={formData.value}
                      onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                      placeholder="50"
                      className="w-1/2 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                      required
                    />
                    <select
                      value={formData.weightUnit}
                      onChange={(e) => setFormData({ ...formData, weightUnit: e.target.value })}
                      className="w-1/2 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl bg-white font-medium cursor-pointer"
                    >
                      {ALL_WEIGHT_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Size / Dimension (e.g. 6, 7, UK 8, XL, 50ml, 22K)
                  </label>
                  <input
                    type="text"
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    placeholder="e.g. 50ml, Medium, 44mm"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Color / Material Finish
                  </label>
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    placeholder="e.g. Silver, Gold, Black"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    MRP (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.mrp}
                    onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Initial Stock Quota <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <VariantImageUploader
                    files={formImageFiles}
                    onChange={setFormImageFiles}
                    onError={(msg) => setFormError(msg)}
                    disabled={isSubmitting}
                    label="Variant Images (Optional)"
                    helperText="JPG, PNG, or WEBP up to 5 MB each."
                    uploadButtonLabel="Select Images"
                  />
                </div>
              </div>
            </form>

            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] shrink-0 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="variant-add-form"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
              >
                {isSubmitting ? 'Adding...' : 'Add Variant'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Variant Stock Modal */}
      {editingVariant && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Update Variant Stock & Images</h3>
              <button
                type="button"
                onClick={() => setEditingVariant(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <span className="text-slate-400 block mb-0.5">SKU</span>
                <span className="font-mono font-bold text-slate-800">{editingVariant.sku}</span>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Adjust Available Units
                </label>
                <input
                  type="number"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white"
                  required
                />
              </div>

              <VariantImageUploader
                existingImages={formExistingImages}
                files={formImageFiles}
                onChange={setFormImageFiles}
                onError={(msg) => setFormError(msg)}
                disabled={isSubmitting}
                label="Variant Images"
                helperText="Saved images from server are shown above. Upload JPG/PNG/WEBP files (max 5 MB each) to send new images."
                uploadButtonLabel="Upload Images"
              />

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingVariant(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white transition-colors cursor-pointer shadow-xs"
                >
                  {isSubmitting ? 'Saving...' : 'Update Variant'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      {deletingVariant && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Delete Variant</h4>
                <p className="text-xs text-slate-500">
                  Delete SKU {deletingVariant.sku}?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingVariant(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default ProductVariantsManager;
