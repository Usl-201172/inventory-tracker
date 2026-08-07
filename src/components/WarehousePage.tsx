import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product, WarehouseEntry } from '@/lib/types';
import { formatPrice, formatDate } from '@/lib/format';
import { Plus, Warehouse, Trash2, X, Search, Pencil } from 'lucide-react';

interface EntryFormState {
  product_id: string;
  name: string;
  quantity: string;
  weight_kg: string;
  cost_per_unit: string;
  sell_price_per_unit: string;
}

const EMPTY_FORM: EntryFormState = {
  product_id: '',
  name: '',
  quantity: '1',
  weight_kg: '',
  cost_per_unit: '',
  sell_price_per_unit: '',
};

export default function WarehousePage() {
  const [entries, setEntries] = useState<WarehouseEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<EntryFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('warehouse_entries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      setError(error.message);
    } else {
      setEntries(data ?? []);
    }
    setLoading(false);
  }, []);

  const loadProducts = useCallback(async () => {
    const { data } = await supabase
      .from('products')
      .select('*')
      .order('name');
    if (data) setProducts(data);
  }, []);

  useEffect(() => {
    loadEntries();
    loadProducts();
  }, [loadEntries, loadProducts]);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(EMPTY_FORM);
  };

  const onProductSelect = (productId: string) => {
    if (!productId) {
      setForm({ ...form, product_id: '', name: '' });
      return;
    }
    const p = products.find((x) => x.id === productId);
    setForm({
      ...form,
      product_id: productId,
      name: p?.name ?? '',
      sell_price_per_unit: p ? String(p.default_price) : form.sell_price_per_unit,
      weight_kg: p?.weight_kg != null ? String(p.weight_kg) : form.weight_kg,
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    const qty = parseFloat(form.quantity) || 0;
    const cost = parseFloat(form.cost_per_unit) || 0;
    const payload = {
      product_id: form.product_id || null,
      name: form.name.trim(),
      quantity: qty,
      weight_kg: form.weight_kg.trim() ? parseFloat(form.weight_kg) : null,
      cost_per_unit: cost,
      sell_price_per_unit: parseFloat(form.sell_price_per_unit) || 0,
      total_cost: Math.round(qty * cost * 100) / 100,
    };
    const { error } = await supabase.from('warehouse_entries').insert(payload);
    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }
    setSaving(false);
    closeForm();
    loadEntries();
  };

  const remove = async (entry: WarehouseEntry) => {
    if (!confirm(`למחוק את הרשומה "${entry.name}"?`)) return;
    const { error } = await supabase
      .from('warehouse_entries')
      .delete()
      .eq('id', entry.id);
    if (error) {
      setError(error.message);
      return;
    }
    loadEntries();
  };

  const filtered = entries.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase()),
  );

  const totalCost = entries.reduce((sum, e) => sum + e.total_cost, 0);
  const totalUnits = entries.reduce((sum, e) => sum + e.quantity, 0);

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">מחסן</h2>
          <p className="text-slate-500 mt-1">
            סה"כ הוזמן: {totalUnits} יחידות · ₪{formatPrice(totalCost)} הוצאה
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-white font-medium shadow-sm transition hover:bg-primary-700 active:scale-95"
        >
          <Plus size={20} />
          הוסף רשומה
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
          placeholder="חיפוש..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-10 pl-4 text-sm shadow-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Warehouse className="animate-pulse" size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Warehouse size={48} className="mb-3 opacity-50" />
          <p className="text-sm">
            {entries.length === 0
              ? 'עדיין אין רשומות במחסן. הוסף את הרשומה הראשונה.'
              : 'אין תוצאות לחיפוש.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((e) => (
            <div
              key={e.id}
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900 truncate">
                    {e.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {formatDate(e.created_at)}
                  </p>
                </div>
                <button
                  onClick={() => remove(e)}
                  className="rounded-lg p-2 text-slate-300 transition hover:bg-error-500/10 hover:text-error-500"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div>
                  <span className="text-slate-400 text-xs block">כמות</span>
                  <span className="font-medium text-slate-700">
                    {formatPrice(e.quantity)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-xs block">משקל</span>
                  <span className="font-medium text-slate-700">
                    {e.weight_kg != null ? `${e.weight_kg} ק"ג` : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-xs block">עלות ליח'</span>
                  <span className="font-medium text-slate-700">
                    ₪{formatPrice(e.cost_per_unit)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-xs block">מחיר מכירה</span>
                  <span className="font-medium text-primary-700">
                    ₪{formatPrice(e.sell_price_per_unit)}
                  </span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">סה"כ עלות</span>
                <span className="font-bold text-slate-900">
                  ₪{formatPrice(e.total_cost)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl animate-scale-in max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 sticky top-0 bg-white rounded-t-3xl">
              <h3 className="text-lg font-bold text-slate-900">רשומת מחסן חדשה</h3>
              <button
                onClick={closeForm}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={save} className="px-6 py-5 space-y-4">
              {error && (
                <div className="rounded-xl bg-error-500/10 border border-error-500/20 px-4 py-3 text-error-600 text-sm">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  בחירת מוצר מהקטלוג (אופציונלי)
                </label>
                <select
                  value={form.product_id}
                  onChange={(e) => onProductSelect(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100 bg-white"
                >
                  <option value="">— בחירה ידנית —</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  שם המוצר
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  autoFocus={!form.product_id}
                  placeholder="שם המוצר"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    כמות
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    משקל כולל (ק"ג)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    value={form.weight_kg}
                    onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                    placeholder="אופציונלי"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    עלות ליח' (₪)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.cost_per_unit}
                    onChange={(e) =>
                      setForm({ ...form, cost_per_unit: e.target.value })
                    }
                    placeholder="כמה שילמתי"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    מחיר מכירה ליח' (₪)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.sell_price_per_unit}
                    onChange={(e) =>
                      setForm({ ...form, sell_price_per_unit: e.target.value })
                    }
                    placeholder="כמה אני מוכר"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                  />
                </div>
              </div>
              {form.quantity && form.cost_per_unit && (
                <div className="rounded-xl bg-slate-100 px-4 py-3 flex items-center justify-between">
                  <span className="text-sm text-slate-500">סה"כ עלות</span>
                  <span className="font-bold text-slate-900">
                    ₪{formatPrice((parseFloat(form.quantity) || 0) * (parseFloat(form.cost_per_unit) || 0))}
                  </span>
                </div>
              )}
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
