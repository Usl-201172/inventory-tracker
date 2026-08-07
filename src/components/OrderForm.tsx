import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product, PaymentMethod, OrderItem } from '@/lib/types';
import { PAYMENT_LABELS } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { X, Plus, Trash2, Search, ShoppingCart, Tag } from 'lucide-react';

export interface OrderFormState {
  customer_name: string;
  customer_phone: string;
  payment_method: PaymentMethod;
  notes: string;
}

interface DraftItem {
  temp_id: string;
  product_id: string | null;
  name: string;
  quantity: string;
  unit_price: string;
  unit: string;
  is_one_time: boolean;
}

interface OrderFormProps {
  onClose: () => void;
  onSaved: () => void;
}

export default function OrderForm({ onClose, onSaved }: OrderFormProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<OrderFormState>({
    customer_name: '',
    customer_phone: '',
    payment_method: 'bit',
    notes: '',
  });
  const [items, setItems] = useState<DraftItem[]>([]);
  const [search, setSearch] = useState('');
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [oneTimeName, setOneTimeName] = useState('');
  const [oneTimePrice, setOneTimePrice] = useState('');
  const [oneTimeQty, setOneTimeQty] = useState('1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    const { data } = await supabase
      .from('products')
      .select('*')
      .order('name');
    if (data) setProducts(data);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  );

  const addProductItem = (p: Product) => {
    setItems((prev) => [
      ...prev,
      {
        temp_id: crypto.randomUUID(),
        product_id: p.id,
        name: p.name,
        quantity: '1',
        unit_price: String(p.default_price),
        unit: p.unit,
        is_one_time: false,
      },
    ]);
    setShowProductPicker(false);
    setSearch('');
  };

  const addOneTimeItem = () => {
    if (!oneTimeName.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        temp_id: crypto.randomUUID(),
        product_id: null,
        name: oneTimeName.trim(),
        quantity: oneTimeQty || '1',
        unit_price: oneTimePrice || '0',
        unit: 'יחידה',
        is_one_time: true,
      },
    ]);
    setOneTimeName('');
    setOneTimePrice('');
    setOneTimeQty('1');
  };

  const updateItem = (tempId: string, field: keyof DraftItem, value: string) => {
    setItems((prev) =>
      prev.map((it) =>
        it.temp_id === tempId ? { ...it, [field]: value } : it,
      ),
    );
  };

  const removeItem = (tempId: string) => {
    setItems((prev) => prev.filter((it) => it.temp_id !== tempId));
  };

  const total = items.reduce((sum, it) => {
    const qty = parseFloat(it.quantity) || 0;
    const price = parseFloat(it.unit_price) || 0;
    return sum + qty * price;
  }, 0);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customer_name.trim()) return;
    if (items.length === 0) {
      setError('הוסף לפחות מוצר אחד להזמנה');
      return;
    }
    setSaving(true);
    setError(null);

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim() || null,
        payment_method: form.payment_method,
        total: Math.round(total * 100) / 100,
        notes: form.notes.trim() || null,
      })
      .select()
      .single();

    if (orderError || !order) {
      setError(orderError?.message ?? 'שגיאה ביצירת הזמנה');
      setSaving(false);
      return;
    }

    const itemRows = items.map((it) => ({
      order_id: order.id,
      product_id: it.product_id,
      name: it.name,
      quantity: parseFloat(it.quantity) || 0,
      unit_price: parseFloat(it.unit_price) || 0,
      line_total: Math.round(
        (parseFloat(it.quantity) || 0) * (parseFloat(it.unit_price) || 0) * 100,
      ) / 100,
      is_one_time: it.is_one_time,
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(itemRows);

    if (itemsError) {
      setError(itemsError.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
      <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl animate-scale-in max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 sticky top-0 bg-white z-10 rounded-t-3xl">
          <h3 className="text-lg font-bold text-slate-900">הזמנה חדשה</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={save} className="px-6 py-5 space-y-5">
          {error && (
            <div className="rounded-xl bg-error-500/10 border border-error-500/20 px-4 py-3 text-error-600 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              שם מלא
            </label>
            <input
              type="text"
              value={form.customer_name}
              onChange={(e) =>
                setForm({ ...form, customer_name: e.target.value })
              }
              required
              autoFocus
              placeholder="שם הלקוח"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              מספר טלפון (אופציונלי)
            </label>
            <input
              type="tel"
              value={form.customer_phone}
              onChange={(e) =>
                setForm({ ...form, customer_phone: e.target.value })
              }
              placeholder="050-1234567"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              אופן תשלום
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm({ ...form, payment_method: m })}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                    form.payment_method === m
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {PAYMENT_LABELS[m]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-slate-700">
                פריטים בהזמנה
              </label>
              <button
                type="button"
                onClick={() => setShowProductPicker(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 transition hover:bg-primary-100"
              >
                <Plus size={16} />
                הוסף מוצר
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                <ShoppingCart size={32} className="mb-2 opacity-50" />
                <p className="text-sm">עדיין אין פריטים בהזמנה</p>
              </div>
            ) : (
              <div className="space-y-2">
                {items.map((it) => {
                  const lineTotal =
                    (parseFloat(it.quantity) || 0) *
                    (parseFloat(it.unit_price) || 0);
                  return (
                    <div
                      key={it.temp_id}
                      className={`rounded-xl border p-3 ${
                        it.is_one_time
                          ? 'border-accent-200 bg-accent-50/50'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {it.is_one_time && (
                            <Tag size={14} className="text-accent-600 shrink-0" />
                          )}
                          <span className="font-medium text-slate-800 truncate">
                            {it.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(it.temp_id)}
                          className="rounded-lg p-1 text-slate-400 transition hover:bg-error-500/10 hover:text-error-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <label className="block text-xs text-slate-500 mb-0.5">
                            כמות
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={it.quantity}
                            onChange={(e) =>
                              updateItem(it.temp_id, 'quantity', e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-primary-400"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="block text-xs text-slate-500 mb-0.5">
                            מחיר ליחידה (₪)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={it.unit_price}
                            onChange={(e) =>
                              updateItem(it.temp_id, 'unit_price', e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-primary-400"
                          />
                        </div>
                        <div className="text-left">
                          <label className="block text-xs text-slate-500 mb-0.5">
                            סה"כ
                          </label>
                          <span className="font-bold text-slate-800 text-sm">
                            ₪{formatPrice(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* One-time item */}
            <div className="mt-3 rounded-xl border border-accent-200 bg-accent-50/40 p-3">
              <p className="text-xs font-medium text-accent-700 mb-2">
                הוספת מוצר חד-פעמי (הנחה, הוצאה וכו')
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <div className="flex-1 min-w-[120px]">
                  <input
                    type="text"
                    value={oneTimeName}
                    onChange={(e) => setOneTimeName(e.target.value)}
                    placeholder="תיאור (לדוגמה: הנחה)"
                    className="w-full rounded-lg border border-accent-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-accent-400"
                  />
                </div>
                <div className="w-20">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={oneTimeQty}
                    onChange={(e) => setOneTimeQty(e.target.value)}
                    placeholder="כמות"
                    className="w-full rounded-lg border border-accent-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-accent-400"
                  />
                </div>
                <div className="w-24">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={oneTimePrice}
                    onChange={(e) => setOneTimePrice(e.target.value)}
                    placeholder="מחיר"
                    className="w-full rounded-lg border border-accent-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-accent-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={addOneTimeItem}
                  disabled={!oneTimeName.trim()}
                  className="rounded-lg bg-accent-500 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-accent-600 disabled:opacity-40"
                >
                  הוסף
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              הערות (אופציונלי)
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              placeholder="הערות על ההזמנה"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100 resize-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-slate-900 px-5 py-4 text-white">
            <span className="text-sm text-slate-300">סה"כ לתשלום</span>
            <span className="text-2xl font-bold">₪{formatPrice(total)}</span>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-primary-600 px-4 py-3 text-white font-medium shadow-sm transition hover:bg-primary-700 active:scale-95 disabled:opacity-50"
            >
              {saving ? 'שומר...' : 'צור הזמנה'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-3 text-slate-600 font-medium transition hover:bg-slate-50"
            >
              ביטול
            </button>
          </div>
        </form>
      </div>

      {/* Product picker modal */}
      {showProductPicker && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl animate-scale-in max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sticky top-0 bg-white">
              <h3 className="text-base font-bold text-slate-900">בחר מוצר</h3>
              <button
                onClick={() => setShowProductPicker(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4">
              <div className="relative mb-3">
                <Search
                  size={18}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="חיפוש..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-10 pl-3 text-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                />
              </div>
              {filteredProducts.length === 0 ? (
                <p className="text-center text-sm text-slate-400 py-8">
                  {products.length === 0
                    ? 'אין מוצרים בקטלוג. הוסף מוצרים בעמוד הקטלוג.'
                    : 'אין תוצאות.'}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {filteredProducts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => addProductItem(p)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-right transition hover:border-primary-300 hover:bg-primary-50"
                    >
                      <div>
                        <span className="font-medium text-slate-800">
                          {p.name}
                        </span>
                        <span className="text-xs text-slate-400 mr-2">
                          / {p.unit}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-primary-700">
                        ₪{formatPrice(p.default_price)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
