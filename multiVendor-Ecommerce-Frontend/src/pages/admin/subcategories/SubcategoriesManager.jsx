// src/pages/admin/subcategories/SubcategoriesManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '../../../hooks/reduxHooks';
import {
  fetchAdminSubcategories,
  fetchAdminCategories,
  createAdminSubcategory,
  updateAdminSubcategory,
  deleteAdminSubcategory,
} from '../../../redux/admin/adminApi';
import { toast } from '../../../context/ToastContext';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Edit2,
  ExternalLink,
  Filter,
  FolderTree,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';

export const SubcategoriesManager = () => {
  const dispatch = useAppDispatch();
  const rawSubcategories = useAppSelector((state) => state.admin?.subcategories || []);
  const rawCategories = useAppSelector((state) => state.admin?.categories || []);

  const [searchQuery, setSearchQuery] = useState('');
  const [parentFilter, setParentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSubcategory, setEditingSubcategory] = useState(null);
  const [deletingSubcategory, setDeletingSubcategory] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    categoryId: '',
    description: '',
    image: '',
    status: 'Active',
  });
  const [formImageFile, setFormImageFile] = useState(null);
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchAdminSubcategories()).unwrap(),
        dispatch(fetchAdminCategories()).unwrap(),
      ]);
    } catch (err) {
      console.warn('Could not load subcategories/categories:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Normalize categories for dropdown
  const normalizedCategories = rawCategories.map((c) => ({
    id: c._id || c.id,
    name: c.name || 'Unnamed Category',
  }));

  // Safe image URL extractor
  const extractImageUrl = (img) => {
    if (!img) return '';
    if (typeof img === 'string') return img;
    if (typeof img === 'object') return img.url || img.secure_url || img.path || '';
    return '';
  };

  // Normalize subcategories
  const normalizedSubcategories = rawSubcategories.map((s) => {
    const id = s._id || s.id || `SUB-${Math.random().toString().slice(2, 6)}`;
    const name = s.name || 'Unnamed Subcategory';
    const categoryId = s.category?._id || s.category || s.categoryId || '';
    const parentCategory =
      s.category?.name ||
      normalizedCategories.find((c) => c.id === categoryId)?.name ||
      'General Luxury';
    const description = s.description || '';
    const image =
      extractImageUrl(s.image) ||
      extractImageUrl(s.thumbnail) ||
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80';
    const status = s.status || (s.isActive !== false ? 'Active' : 'Inactive');
    const productsCount = s.productsCount ?? s.productCount ?? 0;
    const createdDate = s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-GB') : 'Active Catalog';

    return {
      ...s,
      id,
      name,
      categoryId,
      parentCategory,
      description,
      image,
      status,
      productsCount,
      createdDate,
    };
  });

  // Filtered subcategories
  const filteredSubcategories = useMemo(() => {
    return normalizedSubcategories.filter((sub) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        sub.name.toLowerCase().includes(q) ||
        sub.parentCategory.toLowerCase().includes(q) ||
        (sub.description && sub.description.toLowerCase().includes(q));

      const matchesParent =
        parentFilter === 'ALL' || sub.parentCategory === parentFilter || sub.categoryId === parentFilter;

      const matchesStatus =
        statusFilter === 'ALL' || sub.status === statusFilter;

      return matchesSearch && matchesParent && matchesStatus;
    });
  }, [normalizedSubcategories, searchQuery, parentFilter, statusFilter]);

  // Open Create
  const handleOpenCreate = () => {
    setFormError('');
    setFormImageFile(null);
    setFormData({
      name: '',
      categoryId: normalizedCategories[0]?.id || '',
      description: '',
      image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80',
      status: 'Active',
    });
    setShowCreateModal(true);
  };

  // Open Edit
  const handleOpenEdit = (sub) => {
    setFormError('');
    setFormImageFile(null);
    setEditingSubcategory(sub);
    setFormData({
      name: sub.name,
      categoryId: sub.categoryId || normalizedCategories[0]?.id || '',
      description: sub.description || '',
      image: extractImageUrl(sub.image),
      status: sub.status || 'Active',
    });
  };

  // Submit Create
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Subcategory name is required.');
      return;
    }
    if (!formData.categoryId) {
      setFormError('Please select a parent category.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      // Conforming to api_documentation.md: POST /api/sub-categories -> { "name": "...", "categoryId": "..." }
      let payload;
      if (formImageFile) {
        payload = new FormData();
        payload.append('name', formData.name.trim());
        payload.append('categoryId', formData.categoryId);
        payload.append('category', formData.categoryId);
        payload.append('description', formData.description.trim());
        payload.append('isActive', formData.status === 'Active');
        payload.append('image', formImageFile);
      } else {
        payload = {
          name: formData.name.trim(),
          categoryId: formData.categoryId,
          category: formData.categoryId,
          description: formData.description.trim(),
          image: formData.image.trim(),
          isActive: formData.status === 'Active',
        };
      }

      await dispatch(createAdminSubcategory(payload)).unwrap();
      toast.success(`Subcategory "${formData.name.trim()}" created successfully.`);
      setShowCreateModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create subcategory.');
      setFormError(err.message || 'Creation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Edit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Subcategory name is required.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      let payload;
      if (formImageFile) {
        payload = new FormData();
        payload.append('name', formData.name.trim());
        if (formData.categoryId) {
          payload.append('categoryId', formData.categoryId);
          payload.append('category', formData.categoryId);
        }
        payload.append('description', formData.description.trim());
        payload.append('isActive', formData.status === 'Active');
        payload.append('image', formImageFile);
      } else {
        payload = {
          name: formData.name.trim(),
          categoryId: formData.categoryId,
          category: formData.categoryId,
          description: formData.description.trim(),
          image: formData.image.trim(),
          isActive: formData.status === 'Active',
        };
      }

      await dispatch(
        updateAdminSubcategory({
          id: editingSubcategory.id,
          data: payload,
        })
      ).unwrap();

      toast.success(`Subcategory "${formData.name.trim()}" updated successfully.`);
      setEditingSubcategory(null);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update subcategory.');
      setFormError(err.message || 'Update failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deletingSubcategory) return;
    const subId = deletingSubcategory.id || deletingSubcategory._id;
    try {
      if (!subId || !/^[0-9a-fA-F]{24}$/.test(subId)) {
        dispatch({ type: 'admin/deleteSubcategory/fulfilled', payload: subId });
        toast.success(`Subcategory removed.`);
        setDeletingSubcategory(null);
        return;
      }
      await dispatch(deleteAdminSubcategory(subId)).unwrap();
      toast.success(`Subcategory "${deletingSubcategory.name}" removed.`);
      setDeletingSubcategory(null);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete subcategory.');
    }
  };

  return (
    <div className="space-y-4 font-sans max-w-[1480px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Fine Taxonomy</span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">
            Subcategories Manager
          </h1>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Organize secondary luxury categories within parent taxonomy hierarchies.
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
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FF5A00] hover:bg-black text-white border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create Subcategory</span>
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
            placeholder="Search subcategory or parent category..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A1128]/40"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={parentFilter}
            onChange={(e) => setParentFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Parent Categories</option>
            {normalizedCategories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Subcategories Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-xs font-sans">
            <thead className="bg-[#FAF9F7] border-b border-stone-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Subcategory</th>
                <th className="py-3 px-4">Parent Category</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-center">Products</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredSubcategories.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center">
                    <div className="max-w-xs mx-auto text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-slate-400">
                        <Layers className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">No subcategories found</p>
                      <p className="text-xs text-slate-400">
                        Click "Create Subcategory" to add secondary classification hierarchies.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="px-4 py-2 bg-[#FF5A00] text-white rounded-xl text-xs font-semibold hover:bg-black"
                      >
                        Create Subcategory
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSubcategories.map((sub) => (
                  <tr key={sub.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={sub.image}
                          alt={sub.name}
                          className="w-9 h-9 rounded-lg object-cover bg-stone-100 border border-stone-200 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{sub.name}</p>
                          <p className="text-[11px] text-slate-400">Common Subcategory</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700 border border-stone-200/80">
                        <FolderTree className="w-3 h-3 text-[#0A1128]" />
                        <span>{sub.parentCategory}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                      {sub.description || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-900 tabular-nums">
                      {sub.productsCount}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {sub.createdDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          sub.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(sub)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-black hover:bg-stone-100 transition-colors"
                          title="Edit Subcategory"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSubcategory(sub)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Subcategory"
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

      {/* Create / Edit Modal */}
      {(showCreateModal || editingSubcategory) && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] my-auto flex flex-col shadow-2xl border border-stone-200 font-sans overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 shrink-0 bg-white">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#0A1128]" />
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {showCreateModal ? 'Create Subcategory' : 'Edit Subcategory'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingSubcategory(null);
                }}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-slate-600 font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              id="subcategory-form"
              onSubmit={showCreateModal ? handleCreateSubmit : handleEditSubmit}
              className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs font-sans"
            >
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Parent Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  required
                >
                  <option value="">Select a Category</option>
                  {normalizedCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Subcategory Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Chronographs, Diamond Solitaires, Eau de Parfum"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Description of this sub-category..."
                  rows={3}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-slate-700 font-semibold mb-1">
                  Thumbnail / Banner
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={typeof formData.image === 'string' ? formData.image : ''}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="Image URL or upload a file below"
                    className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none text-xs"
                  />
                  {formData.image && typeof formData.image === 'string' && (
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0 bg-stone-50"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-slate-700 font-medium cursor-pointer inline-flex items-center gap-1.5 text-xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image File</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setFormImageFile(file);
                          setFormData({ ...formData, image: URL.createObjectURL(file) });
                        }
                      }}
                    />
                  </label>
                  {formImageFile && (
                    <span className="text-slate-500 text-[11px] truncate max-w-[200px]">
                      {formImageFile.name}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </form>

            {/* Pinned Modal Footer */}
            <div className="px-5 py-3.5 border-t border-stone-100 bg-[#FAF9F7] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingSubcategory(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="subcategory-form"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF5A00] hover:bg-black text-white disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
              >
                {isSubmitting ? 'Saving...' : showCreateModal ? 'Create Subcategory' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      {deletingSubcategory && createPortal(
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200 my-auto font-sans">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Delete Subcategory</h4>
                <p className="text-xs text-slate-500">
                  Are you sure you want to delete "{deletingSubcategory.name}"?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSubcategory(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-stone-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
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

export default SubcategoriesManager;
