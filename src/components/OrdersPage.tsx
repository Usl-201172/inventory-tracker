import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Order, OrderItem } from '@/lib/types';
import { PAYMENT_LABELS } from '@/lib/types';
import { formatPrice, formatDate } from '@/lib/format';
import OrderForm from './OrderForm';
import {
  Plus,
  ClipboardList,
  CheckCircle2,
  Circle,
  Banknote,
  Trash2,
  X,
  ChevronLeft,
} from 'lucide-react';

type FilterKey = 'all' | 'pending' | 'arrived' | 'paid';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'הכל' },
  { key: 'pending', label: 'ממתינות' },
  { key: 'arrived', label: 'הגיעו' },
  { key: 'paid', label: 'שולמו' },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Order | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    if (error) {
      setError(error.message);
    } else {
      setOrders(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filtered = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return !o.arrived && !o.paid;
    if (filter === 'arrived') return o.arrived;
    if (filter === 'paid') return o.paid;
    return true;
  });

  const toggleArrived = async (o: Order) => {
    const newVal = !o.arrived;
    setOrders((prev) =>
      prev.map((x) => (x.id === o.id ? { ...x, arrived: newVal } : x)),
    );
    if (selected?.id === o.id) {
      setSelected({ ...selected, arrived: newVal });
    }
    const { error } = await supabase
      .from('orders')
      .update({ arrived: newVal })
      .eq('id', o.id);
    if (error) {
      setError(error.message);
      loadOrders();
    }
  };

  const togglePaid = async (o: Order) => {
    const newVal = !o.paid;
    setOrders((prev) =>
      prev.map((x) => (x.id === o.id ? { ...x, paid: newVal } : x)),
    );
    if (selected?.id === o.id) {
      setSelected({ ...selected, paid: newVal });
    }
    const { error } = await supabase
      .from('orders')
      .update({ paid: newVal })
      .eq('id', o.id);
    if (error) {
      setError(error.message);
      loadOrders();
    }
  };

  const remove = async (o: Order) => {
    if (!confirm(`למחוק את ההזמנה של "${o.customer_name}"?`)) return;
    const { error } = await supabase.from('orders').delete().eq('id', o.id);
    if (error) {
      setError(error.message);
      return;
    }
    if (selected?.id === o.id) setSelected(null);
    loadOrders();
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">הזמנות</h2>
          <p className="text-slate-500 mt-1">{orders.length} הזמנות סך הכל</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-white font-medium shadow-sm transition hover:bg-primary-700 active:scale-95"
        >
          <Plus size={20} />
          הזמנה חדשה
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-error-500/10 border border-error-500/20 px-4 py-3 text-error-600 text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const count =
            f.key === 'all'
              ? orders.length
              : f.key === 'pending'
                ? orders.filter((o) => !o.arrived && !o.paid).length
                : f.key === 'arrived'
                  ? orders.filter((o) => o.arrived).length
                  : orders.filter((o) => o.paid).length;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                filter === f.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              {f.label} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <ClipboardList className="animate-pulse" size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <ClipboardList size={48} className="mb-3 opacity-50" />
          <p className="text-sm">
            {orders.length === 0
              ? 'עדיין אין הזמנות. צור את ההזמנה הראשונה.'
              : 'אין הזמנות בקטגוריה זו.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => (
            <div
              key={o.id}
              onClick={() => setSelected(o)}
              className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md hover:border-primary-200"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-slate-900 truncate">
                      {o.customer_name}
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {PAYMENT_LABELS[o.payment_method]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {formatDate(o.created_at)}
                    {o.order_items && (
                      <span> · {o.order_items.length} פריטים</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-left">
                    <div className="text-lg font-bold text-slate-900">
                      ₪{formatPrice(o.total)}
                    </div>
                  </div>
                  <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => toggleArrived(o)}
                      className={`rounded-lg p-2 transition ${
                        o.arrived
                          ? 'text-primary-600 bg-primary-50'
                          : 'text-slate-300 hover:text-slate-500 hover:bg-slate-100'
                      }`}
                      title={o.arrived ? 'הגיע' : 'טרם הגיע'}
                    >
                      <CheckCircle2 size={20} />
                    </button>
                    <button
                      onClick={() => togglePaid(o)}
                      className={`rounded-lg p-2 transition ${
                        o.paid
                          ? 'text-success-600 bg-success-500/10'
                          : 'text-slate-300 hover:text-slate-500 hover:bg-slate-100'
                      }`}
                      title={o.paid ? 'שולם' : 'טרם שולם'}
                    >
                      <Banknote size={20} />
                    </button>
                  </div>
                  <ChevronLeft
                    size={18}
                    className="text-slate-300 group-hover:text-primary-500 transition shrink-0"
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                {o.arrived && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700">
                    <CheckCircle2 size={12} /> הגיע
                  </span>
                )}
                {o.paid && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-500/10 px-2.5 py-0.5 text-xs font-medium text-success-700">
                    <Banknote size={12} /> שולם
                  </span>
                )}
                {!o.arrived && !o.paid && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-500/10 px-2.5 py-0.5 text-xs font-medium text-warning-600">
                    <Circle size={12} /> ממתין
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <OrderForm
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            loadOrders();
          }}
        />
      )}

      {selected && (
        <OrderDetail
          order={selected}
          onClose={() => setSelected(null)}
          onToggleArrived={() => toggleArrived(selected)}
          onTogglePaid={() => togglePaid(selected)}
          onDelete={() => remove(selected)}
        />
      )}
    </div>
  );
}

function OrderDetail({
  order,
  onClose,
  onToggleArrived,
  onTogglePaid,
  onDelete,
}: {
  order: Order;
  onClose: () => void;
  onToggleArrived: () => void;
  onTogglePaid: () => void;
  onDelete: () => void;
}) {
  const items: OrderItem[] = order.order_items ?? [];
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl animate-scale-in max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 sticky top-0 bg-white rounded-t-3xl">
          <h3 className="text-lg font-bold text-slate-900">פרטי הזמנה</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>
        <div className="px-6 py-5 space-y-5">
          <div>
            <h4 className="text-xl font-bold text-slate-900">
              {order.customer_name}
            </h4>
            {order.customer_phone && (
              <p className="text-sm text-slate-600 mt-1" dir="ltr" style={{ textAlign: 'right' }}>
                {order.customer_phone}
              </p>
            )}
            <p className="text-sm text-slate-400 mt-1">
              {formatDate(order.created_at)}
            </p>
          </div>

          <div className="flex gap-2 flex-wrap">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
              תשלום: {PAYMENT_LABELS[order.payment_method]}
            </span>
            {order.arrived ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-700">
                <CheckCircle2 size={14} /> הגיע
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-500">
                <Circle size={14} /> טרם הגיע
              </span>
            )}
            {order.paid ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-500/10 px-3 py-1 text-sm font-medium text-success-700">
                <Banknote size={14} /> שולם
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-500">
                <Circle size={14} /> טרם שולם
              </span>
            )}
          </div>

          <div>
            <h5 className="text-sm font-medium text-slate-700 mb-2">פריטים</h5>
            <div className="space-y-2">
              {items.map((it) => (
                <div
                  key={it.id}
                  className={`flex items-center justify-between rounded-xl border p-3 ${
                    it.is_one_time
                      ? 'border-accent-200 bg-accent-50/40'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-medium text-slate-800">{it.name}</span>
                    <span className="text-xs text-slate-400 mr-2">
                      {formatPrice(it.quantity)} × ₪{formatPrice(it.unit_price)}
                    </span>
                  </div>
                  <span className="font-bold text-slate-800">
                    ₪{formatPrice(it.line_total)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {order.notes && (
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-xs font-medium text-slate-500 mb-1">הערות</p>
              <p className="text-sm text-slate-700">{order.notes}</p>
            </div>
          )}

          <div className="flex items-center justify-between rounded-2xl bg-slate-900 px-5 py-4 text-white">
            <span className="text-sm text-slate-300">סה"כ</span>
            <span className="text-2xl font-bold">₪{formatPrice(order.total)}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onToggleArrived}
              className={`rounded-xl border-2 px-4 py-3 font-medium transition ${
                order.arrived
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-slate-200 text-slate-600 hover:border-primary-300'
              }`}
            >
              {order.arrived ? '✓ הגיע' : 'סמן כהגיע'}
            </button>
            <button
              onClick={onTogglePaid}
              className={`rounded-xl border-2 px-4 py-3 font-medium transition ${
                order.paid
                  ? 'border-success-500 bg-success-500/10 text-success-700'
                  : 'border-slate-200 text-slate-600 hover:border-success-500'
              }`}
            >
              {order.paid ? '✓ שולם' : 'סמן כשולם'}
            </button>
          </div>

          <button
            onClick={onDelete}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-error-500/20 px-4 py-2.5 text-error-600 font-medium transition hover:bg-error-500/10"
          >
            <Trash2 size={18} />
            מחק הזמנה
          </button>
        </div>
      </div>
    </div>
  );
}
