import React, { useState, useEffect } from 'react';
import { fetchTransactions } from '../services/api';
import type { Transaction } from '../services/api';

export const Transactions: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await fetchTransactions();
        setTransactions(list);
      } catch (err: any) {
        setError(err.message || 'Failed to load transaction history.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto mt-24 px-4 pb-20 select-none">
      <div className="flex flex-col gap-2 border-b border-outline-variant/30 pb-6 mb-8">
        <h2 className="font-display text-4xl font-light text-primary dark:text-primary-fixed-dim">Transaction History</h2>
        <p className="font-body-md text-xs text-secondary/60">View all your payment transactions and billing details.</p>
      </div>

      <div className="bg-surface-container-high dark:bg-white/5 rounded-2xl border border-outline-variant/20 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-body-md text-sm">
            <thead>
              <tr className="bg-primary/5 border-b border-outline-variant/20">
                <th className="p-4 font-bold text-xs text-secondary uppercase tracking-wider">Date</th>
                <th className="p-4 font-bold text-xs text-secondary uppercase tracking-wider">Payment ID</th>
                <th className="p-4 font-bold text-xs text-secondary uppercase tracking-wider">Order ID</th>
                <th className="p-4 font-bold text-xs text-secondary uppercase tracking-wider">Method</th>
                <th className="p-4 font-bold text-xs text-secondary uppercase tracking-wider">Amount</th>
                <th className="p-4 font-bold text-xs text-secondary uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-secondary/80">
                    <span className="material-symbols-outlined animate-spin align-middle mr-2">sync</span>
                    Loading transactions...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-error">
                    {error}
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-secondary/50">
                    No transactions found. Upgrade your account to unlock premium features!
                  </td>
                </tr>
              ) : (
                transactions.map(t => {
                  const date = new Date(t.createdAt).toLocaleString();
                  const amountFormatted = `₹${(t.amount / 100).toFixed(2)}`;
                  const isSuccess = t.status === 'SUCCESS';
                  return (
                    <tr key={t.id} className="hover:bg-white/10 dark:hover:bg-white/5 transition-colors">
                      <td className="p-4 text-on-surface/90 text-xs font-semibold">{date}</td>
                      <td className="p-4"><code className="text-xs text-primary dark:text-primary-fixed-dim bg-primary/5 dark:bg-primary-fixed-dim/5 px-2 py-1 rounded">{t.paymentId}</code></td>
                      <td className="p-4"><code className="text-xs text-secondary bg-secondary/5 px-2 py-1 rounded">{t.orderId}</code></td>
                      <td className="p-4 text-on-surface-variant text-xs font-medium">{t.method || 'Card'}</td>
                      <td className="p-4 text-on-surface text-xs font-bold">{amountFormatted}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isSuccess 
                            ? 'bg-green-100/50 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                            : 'bg-red-100/50 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {isSuccess ? 'Success' : 'Failed'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default Transactions;
