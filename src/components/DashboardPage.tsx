import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { WarehouseEntry, Order } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Package,
  ShoppingCart,
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
} from 'lucide-react';

export default function DashboardPage() {
  const [entries, setEntries] = useState<WarehouseEntry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [whRes, ordRes] = await Promise.all([
      supabase.from('warehouse_entries').select('*'),
      supabase.from('orders').select('*'),
    ]);
    if (whRes.data) setEntries(whRes.data);
    if (ordRes.data) setOrders(ordRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalExpenses = entries.reduce((s, e) => s + e.total_cost, 0);
  const paidOrders = orders.filter((o) => o.paid);
  const totalIncome = paidOrders.reduce((s, o) => s + o.total, 0);
  const pendingIncome = orders
    .filter((o) => !o.paid)
    .reduce((s, o) => s + o.total, 0);
  const profit = totalIncome - totalExpenses;

  const byProduct = new Map<string, { name: string; cost: number; income: number }>();
  for (const e of entries) {
    const key = e.name;
    const cur = byProduct.get(key) ?? { name: e.name, cost: 0, income: 0 };
    cur.cost += e.total_cost;
    byProduct.set(key, cur);
  }
  for (const o of paidOrders) {
    const items = o.order_items ?? [];
    for (const it of items) {
      const key = it.name;
      const cur = byProduct.get(key) ?? { name: it.name, cost: 0, income: 0 };
      cur.income += it.line_total;
      byProduct.set(key, cur);
    }
  }
  const productRows = Array.from(byProduct.values())
    .map((r) => ({ ...r, profit: r.income - r.cost }))
    .sort((a, b) => Math.abs(b.profit) - Math.abs(a.profit));

  const maxBar = Math.max(totalExpenses, totalIncome, 1);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <BarChart3 className="animate-pulse" size={32} />
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">לוח בקרה</h2>
        <p className="text-slate-500 mt-1">סיכום הוצאות, הכנסות ורווח</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">הוצאות (מחסן)</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-error-500/10 text-error-500">
              <TrendingDown size={20} />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3">
            ₪{formatPrice(totalExpenses)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {entries.length} רשומות מחסן
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">הכנסות (שולמו)</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-500/10 text-success-600">
              <TrendingUp size={20} />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3">
            ₪{formatPrice(totalIncome)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {paidOrders.length} הזמנות שולמו
          </p>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-sm ${
            profit >= 0
              ? 'border-primary-200 bg-primary-50/50'
              : 'border-error-500/20 bg-error-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">רווח נקי</span>
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                profit >= 0
                  ? 'bg-primary-600 text-white'
                  : 'bg-error-500 text-white'
              }`}
            >
              <Wallet size={20} />
            </div>
          </div>
          <p
            className={`text-2xl font-bold mt-3 ${
              profit >= 0 ? 'text-primary-700' : 'text-error-600'
            }`}
          >
            ₪{formatPrice(profit)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {profit >= 0 ? 'רווח' : 'הפסד'} ·{' '}
            {totalExpenses > 0
              ? `${Math.round((profit / totalExpenses) * 100)}%`
              : '—'}
          </p>
        </div>
      </div>

      {/* Pending income + order count */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning-500/10 text-warning-600">
            <ShoppingCart size={18} />
          </div>
          <div>
            <p className="text-xs text-slate-400">סה"כ הזמנות</p>
            <p className="text-lg font-bold text-slate-900">{orders.length}</p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success-500/10 text-success-600">
            <ArrowUpCircle size={18} />
          </div>
          <div>
            <p className="text-xs text-slate-400">שולמו</p>
            <p className="text-lg font-bold text-slate-900">{paidOrders.length}</p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <ArrowDownCircle size={18} />
          </div>
          <div>
            <p className="text-xs text-slate-400">ממתינות לתשלום</p>
            <p className="text-lg font-bold text-slate-900">
              {orders.length - paidOrders.length}
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning-500/10 text-warning-600">
            <Package size={18} />
          </div>
          <div>
            <p className="text-xs text-slate-400">הכנסה ממתינה</p>
            <p className="text-lg font-bold text-slate-900">
              ₪{formatPrice(pendingIncome)}
            </p>
          </div>
        </div>
      </div>

      {/* Expenses vs income bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-medium text-slate-700 mb-4">
          הוצאות מול הכנסות
        </h3>
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm text-slate-500">הוצאות</span>
              <span className="text-sm font-semibold text-error-500">
                ₪{formatPrice(totalExpenses)}
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-error-500 transition-all duration-500"
                style={{ width: `${(totalExpenses / maxBar) * 100}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm text-slate-500">הכנסות</span>
              <span className="text-sm font-semibold text-success-600">
                ₪{formatPrice(totalIncome)}
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-success-500 transition-all duration-500"
                style={{ width: `${(totalIncome / maxBar) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Per-product breakdown */}
      {productRows.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-medium text-slate-700 mb-4">
            פירוט לפי מוצר
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-right text-xs text-slate-400 border-b border-slate-100">
                  <th className="pb-2 font-medium">מוצר</th>
                  <th className="pb-2 font-medium">עלות</th>
                  <th className="pb-2 font-medium">הכנסה</th>
                  <th className="pb-2 font-medium">רווח</th>
                </tr>
              </thead>
              <tbody>
                {productRows.map((r) => (
                  <tr
                    key={r.name}
                    className="border-b border-slate-50 last:border-0"
                  >
                    <td className="py-2.5 font-medium text-slate-800">{r.name}</td>
                    <td className="py-2.5 text-error-500">
                      ₪{formatPrice(r.cost)}
                    </td>
                    <td className="py-2.5 text-success-600">
                      ₪{formatPrice(r.income)}
                    </td>
                    <td
                      className={`py-2.5 font-semibold ${
                        r.profit >= 0 ? 'text-primary-700' : 'text-error-600'
                      }`}
                    >
                      ₪{formatPrice(r.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
