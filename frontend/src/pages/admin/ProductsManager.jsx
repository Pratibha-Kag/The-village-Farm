import React, { useState } from 'react';
import { useFarm } from '../../context/FarmContext';
import { Modal } from '../../components/ui/Modal';
import { Plus, Edit, Trash2, Eye, CheckCircle2, XCircle, Search, Star, Package, ChevronDown, Check } from 'lucide-react';

export const ProductsManager = () => {
  const { products, categories, addProduct, updateProduct, deleteProduct, toggleProductActive, addCategory } = useFarm();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [isAddCatOpen, setIsAddCatOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    category: 'Chicken',
    price: 300,
    unit: 'per 1kg pack',
    weight: '1.0 kg',
    stock: 25,
    description: '',
    origin: 'The Village Farm - Shed A',
    freshness: 'Harvested fresh at 5:00 AM daily',
    storage: 'Keep chilled at 0-4°C.'
  });

  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategory === 'All' ||
      p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleSaveProduct = (e) => {
    e.preventDefault();
    if (editingProduct) {
      updateProduct(editingProduct.id, {
        ...formData,
        price: Number(formData.price),
        stock: Number(formData.stock)
      });
      setEditingProduct(null);
    } else {
      addProduct({
        ...formData,
        price: Number(formData.price),
        stock: Number(formData.stock)
      });
      setIsAddModalOpen(false);
    }
    setFormData({
      name: '',
      category: 'Chicken',
      price: 300,
      unit: 'per 1kg pack',
      weight: '1.0 kg',
      stock: 25,
      description: '',
      origin: 'The Village Farm - Shed A',
      freshness: 'Harvested fresh at 5:00 AM daily',
      storage: 'Keep chilled at 0-4°C.'
    });
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category,
      price: product.price,
      unit: product.unit,
      weight: product.weight,
      stock: product.stock,
      description: product.description,
      origin: product.origin,
      freshness: product.freshness,
      storage: product.storage
    });
  };

  return (
    <div className="admin-page-container">
      {/* Top Bar */}
      <div className="admin-action-header">
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', flex: 1, width: '100%' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px', width: '100%' }}>
            <Search
              size={18}
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-text)' }}
            />
            <input
              type="text"
              placeholder="Search products & cuts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '2.5rem' }}
            />
          </div>

          <div
            style={{ position: 'relative', width: 'auto', minWidth: '175px', flexShrink: 0, zIndex: isFilterDropdownOpen ? 8 : 1 }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setIsFilterDropdownOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setIsFilterDropdownOpen(false);
            }}
          >
            <button
              type="button"
              className="form-select"
              aria-label="Filter by product category"
              aria-haspopup="listbox"
              aria-expanded={isFilterDropdownOpen}
              onClick={() => setIsFilterDropdownOpen((open) => !open)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', width: '100%', textAlign: 'left', borderColor: isFilterDropdownOpen ? 'var(--amber-primary)' : undefined, boxShadow: isFilterDropdownOpen ? '0 0 0 3px rgba(209, 18, 67, 0.12)' : undefined }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selectedCategory === 'All' ? 'All Categories' : categories.find((cat) => cat.id === selectedCategory)?.name || selectedCategory}
              </span>
              <ChevronDown size={16} aria-hidden="true" style={{ flexShrink: 0, transform: isFilterDropdownOpen ? 'rotate(180deg)' : undefined }} />
            </button>
            {isFilterDropdownOpen && (
              <div role="listbox" aria-label="Filter by product category" style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, maxHeight: 'min(220px, 30vh)', overflowY: 'auto', overscrollBehavior: 'contain', zIndex: 9, border: '1px solid var(--border-beige)', borderRadius: 'var(--radius-sm)', background: 'var(--white)', boxShadow: 'var(--shadow-sm)' }}>
                {[{ id: 'All', name: 'All Categories' }, ...categories].map((category) => {
                  const selected = category.id === selectedCategory;
                  return (
                    <button key={category.id} type="button" role="option" aria-selected={selected} className="expense-category-option" onClick={() => { setSelectedCategory(category.id); setIsFilterDropdownOpen(false); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', width: '100%', padding: '0.5rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap' }}>
                      <span>{category.name}</span>
                      {selected && <Check size={16} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setIsAddCatOpen(true)}
            className="btn btn-secondary"
            style={{ gap: '0.35rem' }}
          >
            <Plus size={16} />
            <span>Add Category</span>
          </button>

          <button
            onClick={() => {
              setEditingProduct(null);
              setIsAddModalOpen(true);
            }}
            className="btn btn-primary"
            style={{ gap: '0.35rem' }}
          >
            <Plus size={16} />
            <span>Add New Product Cut</span>
          </button>
        </div>
      </div>

      {/* Products Table */}
      <div className="table-container">
        <div className="table-scroll-hint">
          <span>← Scroll horizontally to see all columns →</span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Product Cut</th>
              <th>Category</th>
              <th>Price</th>
              <th>Pack / Unit</th>
              <th>Available Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((p) => (
              <tr key={p.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', minWidth: '220px' }}>
                    <img
                      src={p.image}
                      alt={p.name}
                      style={{ width: '44px', height: '44px', borderRadius: 'var(--radius-xs)', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--charcoal)', whiteSpace: 'normal', lineHeight: 1.3 }}>{p.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted-text)', marginTop: '2px' }}>{p.origin}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="badge badge-amber" style={{ fontSize: '0.75rem' }}>
                    {p.category}
                  </span>
                </td>
                <td>
                  <strong style={{ color: 'var(--charcoal)', fontSize: '0.9375rem' }}>₹{p.price}</strong>
                </td>
                <td>
                  <span style={{ fontSize: '0.8125rem' }}>{p.unit}</span>
                </td>
                <td>
                  <span style={{ fontWeight: 600, color: p.stock < 15 ? 'var(--error-red)' : 'var(--charcoal)' }}>
                    {p.stock} units
                  </span>
                </td>
                <td>
                  <button
                    onClick={() => toggleProductActive(p.id)}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 'var(--radius-full)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: p.isAvailable ? 'var(--success-bg)' : 'var(--error-bg)',
                      color: p.isAvailable ? 'var(--success-green)' : 'var(--error-red)',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {p.isAvailable ? 'Active' : 'Deactivated'}
                  </button>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <button
                      type="button"
                      onClick={() => setViewingProduct(p)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '5px 7px' }}
                      title="View Product"
                      aria-label="View Product"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '5px 7px' }}
                      title="Edit Product"
                      aria-label="Edit Product"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete "${p.name}"?`)) {
                          deleteProduct(p.id);
                        }
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '5px 7px', color: 'var(--error-red)' }}
                      title="Delete Product"
                      aria-label="Delete Product"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* View Product Modal */}
      {viewingProduct && (
        <Modal
          isOpen={!!viewingProduct}
          onClose={() => setViewingProduct(null)}
          title={viewingProduct.name}
          maxWidth="480px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-beige)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--muted-text)' }}>Category</span>
              <strong>{viewingProduct.category}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-beige)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--muted-text)' }}>Price / Unit</span>
              <strong>₹{viewingProduct.price} ({viewingProduct.unit})</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-beige)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--muted-text)' }}>Stock</span>
              <strong>{viewingProduct.stock} units</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-beige)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--muted-text)' }}>Status</span>
              <strong>{viewingProduct.isAvailable ? 'Active' : 'Deactivated'}</strong>
            </div>
            {viewingProduct.description && (
              <div>
                <div style={{ color: 'var(--muted-text)', marginBottom: '0.25rem' }}>Description</div>
                <p style={{ margin: 0, color: 'var(--charcoal)', lineHeight: 1.5 }}>{viewingProduct.description}</p>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
              <button type="button" onClick={() => setViewingProduct(null)} className="btn btn-secondary btn-sm">
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add / Edit Product Modal */}
      {(isAddModalOpen || editingProduct) && (
        <Modal
          isOpen={isAddModalOpen || !!editingProduct}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingProduct(null);
            setIsCategoryDropdownOpen(false);
          }}
          title={editingProduct ? `Edit ${editingProduct.name}` : 'Add New Farm Cut'}
          maxWidth="600px"
        >
          <form onSubmit={handleSaveProduct}>
            <div className="form-group">
              <label className="form-label">Product Name *</label>
              <input
                type="text"
                required
                className="form-input"
                placeholder="e.g. Free-Range Chicken Breast Fillets"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" id="product-category-label">Category *</label>
                <div
                  style={{ position: 'relative', zIndex: isCategoryDropdownOpen ? 5 : 'auto' }}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setIsCategoryDropdownOpen(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && isCategoryDropdownOpen) {
                      event.stopPropagation();
                      setIsCategoryDropdownOpen(false);
                    }
                  }}
                >
                  <button
                    type="button"
                    id="product-category-trigger"
                    className="form-select"
                    aria-labelledby="product-category-label"
                    aria-haspopup="listbox"
                    aria-expanded={isCategoryDropdownOpen}
                    aria-controls="product-category-options"
                    onClick={() => setIsCategoryDropdownOpen((open) => !open)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      textAlign: 'left',
                      minWidth: 0,
                      backgroundColor: isCategoryDropdownOpen ? 'var(--amber-soft)' : 'var(--white)',
                      borderColor: isCategoryDropdownOpen ? 'var(--amber-primary)' : undefined,
                      boxShadow: isCategoryDropdownOpen ? '0 0 0 3px rgba(209, 18, 67, 0.12)' : undefined,
                      transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast), background-color var(--transition-fast)'
                    }}
                  >
                    <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                      {categories.find((cat) => cat.id === formData.category)?.name || formData.category}
                      {categories.find((cat) => cat.id === formData.category)?.isComingSoon ? ' (Coming Soon)' : ''}
                    </span>
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      style={{
                        flexShrink: 0,
                        transform: isCategoryDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform var(--transition-fast)'
                      }}
                    />
                  </button>
                  {isCategoryDropdownOpen && (
                    <div
                      id="product-category-options"
                      role="listbox"
                      aria-labelledby="product-category-label"
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 0.35rem)',
                        left: 0,
                        right: 0,
                        width: '100%',
                        maxHeight: 'min(220px, 30vh)',
                        overflowY: 'auto',
                        overscrollBehavior: 'contain',
                        zIndex: 6,
                        border: '1px solid var(--border-beige)',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--white)',
                        boxShadow: 'var(--shadow-sm)'
                      }}
                    >
                      {categories.map((cat) => {
                        const selected = cat.id === formData.category;
                        const label = `${cat.name}${cat.isComingSoon ? ' (Coming Soon)' : ''}`;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="option"
                            className="expense-category-option"
                            aria-selected={selected}
                            onClick={() => {
                              setFormData((current) => ({ ...current, category: cat.id }));
                              setIsCategoryDropdownOpen(false);
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '0.5rem',
                              width: '100%',
                              padding: '0.625rem 0.75rem',
                              textAlign: 'left',
                              lineHeight: 1.4
                            }}
                          >
                            <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{label}</span>
                            {selected && <Check size={16} aria-hidden="true" style={{ flexShrink: 0 }} />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Price (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  className="form-input"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Unit Specification *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. per 1kg pack"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Current Stock Units *</label>
                <input
                  type="number"
                  required
                  min={0}
                  className="form-input"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Product Description</label>
              <textarea
                rows={3}
                className="form-textarea"
                placeholder="Description of the cut, flavor, and culinary suitability..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingProduct(null);
                }}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                Save Product
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Category Modal */}
      {isAddCatOpen && (
        <Modal
          isOpen={isAddCatOpen}
          onClose={() => setIsAddCatOpen(false)}
          title="Add Store Category"
          maxWidth="420px"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const created = addCategory({ name: newCategoryName, isComingSoon: false });
              if (created) {
                setFormData((prev) => ({ ...prev, category: created.id }));
                setNewCategoryName('');
                setIsAddCatOpen(false);
              }
            }}
          >
            <div className="form-group">
              <label className="form-label">Category Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Duck & Quail"
                className="form-input"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setIsAddCatOpen(false)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                Add Category
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
