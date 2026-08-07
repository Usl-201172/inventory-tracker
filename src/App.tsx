import { useState } from 'react';
import ProductsPage from '@/components/ProductsPage';
import OrdersPage from '@/components/OrdersPage';
import WarehousePage from '@/components/WarehousePage';
import DashboardPage from '@/components/DashboardPage';
import { Apple, ClipboardList, Warehouse, BarChart3 } from 'lucide-react';

type Tab = 'dashboard' | 'orders' | 'products' | 'warehouse';

const TABS: { key: Tab; label: string; icon: typeof Apple }[] = [
  { key: 'dashboard', label: 'לוח בקרה', icon: BarChart3 },
  { key: 'orders', label: 'הזמנות', icon: ClipboardList },
  { key: 'products', label: 'קטלוג מוצרים', icon: Apple },
  { key: 'warehouse', label: 'מחסן', icon: Warehouse },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard');

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white shadow-sm">
                <Apple size={20} />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 leading-tight">
                  ניהול הזמנות
                </h1>
                <p className="text-xs text-slate-400 leading-tight">
                  פירות וירקות
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <nav className="sticky top-16 z-30 bg-slate-50/80 backdrop-blur-md border-b border-slate-200">
        <div className="mx-auto max-w-4xl px-4">
          <div className="flex gap-1 py-2 overflow-x-auto">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition shrink-0 ${
                  tab === key
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-4 py-6 pb-24">
        {tab === 'dashboard' && <DashboardPage />}
        {tab === 'orders' && <OrdersPage />}
        {tab === 'products' && <ProductsPage />}
        {tab === 'warehouse' && <WarehousePage />}
      </main>
    </div>
  );
}
