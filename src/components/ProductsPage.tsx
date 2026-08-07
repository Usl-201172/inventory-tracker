import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/lib/types';
import { Plus, Pencil, Trash2, Package, X, Search } from 'lucide-react';
import { formatPrice } from '@/lib/format';

interface ProductFormState {
  name: string;
  unit: string;
  default_price: string;
  weight_kg: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  unit: 'ק"ג',
  default_price: '',
  weight_kg: '',
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name');
    if (error) {
      setError(error.message);
    } else {
      setProducts(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      unit: p.unit,
      default_price: String(p.default_price),
      weight_kg: p.weight_kg != null ? String(p.weight_kg) : '',
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      unit: form.unit.trim() || 'יחידה',
      default_price: parseFloat(form.default_price) || 0,
      weight_kg: form.weight_kg.trim() ? parseFloat(form.weight_kg) : null,
    };
    if (editing) {
      const { error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', editing.id);
      if (error) setError(error.message);
    } else {
      const { error } = await supabase.from('products').insert(payload);
      if (error) setError(error.message);
    }
    setSaving(false);
    closeForm();
    loadProducts();
  };

  const remove = async (p: Product) => {
    if (!confirm(`למחוק את "${p.name}"?`)) return;
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    if (error) setError(error.message);
    loadProducts();
  };

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">קטלוג מוצרים</h2>
          <p className="text-slate-500 mt-1">
            {products.length} מוצרים בקטלוג
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-white font-medium shadow-sm transition hover:bg-primary-700 active:scale-95"
        >
          <Plus size={20} />
          הוסף מוצר
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-error-500/10 border border-error-500/20 px-4 py-3 text-error-600 text-sm">
          {error}
        </div>
      )}

      <div className="relative mb-5">
        <Search
          size={18}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="חיפוש מוצר..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-10 pl-4 text-sm shadow-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Package className="animate-pulse" size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Package size={48} className="mb-3 opacity-50" />
          <p className="text-sm">
            {products.length === 0
              ? 'עדיין אין מוצרים. הוסף את המוצר הראשון.'
              : 'אין תוצאות לחיפוש.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md hover:border-primary-200"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900 truncate">
                    {p.name}
                  </h3>
                </div>
                <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => openEdit(p)}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-primary-600"
                    aria-label="עריכה"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => remove(p)}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-error-500/10 hover:text-error-500"
                    aria-label="מחיקה"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div className="text-sm text-slate-500">
                  <span>ליחידת {p.unit}</span>
                  {p.weight_kg != null && (
                    <span className="text-slate-400"> · {p.weight_kg} ק"ג</span>
                  )}
                </div>
                <span className="text-lg font-bold text-primary-700">
                  ₪{formatPrice(p.default_price)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 sticky top-0 bg-white rounded-t-3xl">
              <h3 className="text-lg font-bold text-slate-900">
                {editing ? 'עריכת מוצר' : 'מוצר חדש'}
              </h3>
              <button
                onClick={closeForm}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={save} className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  שם המוצר
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  autoFocus
                  placeholder="לדוגמה: עגבנייה"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    יחידת מידה
                  </label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder='ק"ג / יח'
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    מחיר ברירת מחדל (₪)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.default_price}
                    onChange={(e) =>
                      setForm({ ...form, default_price: e.target.value })
                    }
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  משקל בק"ג (אופציונלי)
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  value={form.weight_kg}
                  onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                  placeholder="לדוגמה: 0.5"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-primary-600 px-4 py-2.5 text-white font-medium shadow-sm transition hover:bg-primary-700 active:scale-95 disabled:opacity-50"
                >
                  {saving ? 'שומר...' : 'שמור'}
                </button>
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-slate-600 font-medium transition hover:bg-slate-50"
                >
                  ביטול
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
