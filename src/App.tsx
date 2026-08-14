import React, { useState } from 'react';
import { POSProvider, usePOS } from './context/POSContext';
import { Navbar } from './components/Navbar';
import { WaiterFloorPlan } from './components/waiter/WaiterFloorPlan';
import { WaiterOrderPad } from './components/waiter/WaiterOrderPad';
import { WaiterBillingModal } from './components/waiter/WaiterBillingModal';
import { KitchenDisplay } from './components/kds/KitchenDisplay';
import { CashierConsole } from './components/cashier/CashierConsole';
import { OwnerDashboard } from './components/owner/OwnerDashboard';
import { RestaurantTable } from './types';

const POSMain: React.FC = () => {
  const { currentRole } = usePOS();

  // Active modal/screen states for Waiter role
  const [activeOrderingTable, setActiveOrderingTable] = useState<RestaurantTable | null>(null);
  const [activeBillingTable, setActiveBillingTable] = useState<RestaurantTable | null>(null);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Navigation */}
      <Navbar />

      {/* Main View Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* 1. Waiter Role */}
        {currentRole === 'waiter' && (
          <div>
            {activeOrderingTable ? (
              <WaiterOrderPad
                table={activeOrderingTable}
                onBack={() => setActiveOrderingTable(null)}
                onProceedToBilling={() => {
                  setActiveBillingTable(activeOrderingTable);
                  setActiveOrderingTable(null);
                }}
              />
            ) : (
              <WaiterFloorPlan
                onSelectTableForOrder={(tbl) => setActiveOrderingTable(tbl)}
                onOpenBilling={(tbl) => setActiveBillingTable(tbl)}
              />
            )}

            {/* Waiter Billing Modal */}
            {activeBillingTable && (
              <WaiterBillingModal
                table={activeBillingTable}
                onClose={() => setActiveBillingTable(null)}
              />
            )}
          </div>
        )}

        {/* 2. Kitchen KDS Role */}
        {currentRole === 'kitchen' && <KitchenDisplay />}

        {/* 3. Cashier Console Role */}
        {currentRole === 'cashier' && <CashierConsole />}

        {/* 4. Owner Dashboard Role */}
        {currentRole === 'owner' && <OwnerDashboard />}
      </main>

      {/* Global Status Bar Footer */}
      <footer className="bg-white border-t border-slate-200 py-3 px-6 text-center text-xs text-slate-500 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-700">DineFlow POS Engine • Multi-Device Real-Time Active</span>
          </div>
          <p className="text-xs text-slate-400">
            Switch roles in top bar to test live sync across Waiter, Kitchen KDS, Cashier Gate & Owner.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <POSProvider>
      <POSMain />
    </POSProvider>
  );
}
