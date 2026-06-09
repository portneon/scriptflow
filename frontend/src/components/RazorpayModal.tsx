import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { savePayment } from '../services/api';

interface RazorpayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const RazorpayModal: React.FC<RazorpayModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  const handlePaymentSubmit = async (status: 'SUCCESS' | 'FAILED') => {
    setLoading(true);
    setError(null);
    
    const paymentId = 'pay_' + Math.random().toString(36).substring(2, 11);
    const orderId = 'order_' + Math.random().toString(36).substring(2, 11);
    const amount = 49900; // ₹499.00
    
    try {
      const data = await savePayment({
        paymentId,
        orderId,
        amount,
        status
      });

      if (data && status === 'SUCCESS') {
        triggerConfetti();
        onSuccess();
        onClose();
      } else {
        setError('Payment Failed. Sandbox simulator returned status: FAILED.');
      }
    } catch (err: any) {
      setError(err.message || 'Payment simulation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-[440px] bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden border border-outline-variant/30 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Razorpay Header */}
        <header className="p-6 border-b border-outline-variant/20 flex justify-between items-center bg-primary/5 dark:bg-white/5">
          <div className="flex items-center gap-4">
            <span className="w-10 h-10 bg-primary text-white font-bold text-base flex items-center justify-center rounded-xl shadow-md">
              SF
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-on-surface">ScriptFlow Premium</h3>
              <p className="text-[10px] text-secondary font-semibold uppercase tracking-wider">Upgrade sandbox mode</p>
            </div>
          </div>
          <button onClick={onClose} className="material-symbols-outlined text-secondary hover:text-primary active:scale-90 transition-all">
            close
          </button>
        </header>

        {/* Modal Body */}
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center bg-primary/5 dark:bg-primary-fixed-dim/5 p-4 rounded-xl border border-primary/10">
            <span className="text-xs font-bold text-secondary uppercase">Amount to Pay</span>
            <span className="font-display text-2xl font-light text-primary dark:text-primary-fixed-dim">₹499.00</span>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 text-xs">
              <span className="material-symbols-outlined text-primary dark:text-primary-fixed-dim text-lg">check_circle</span>
              <p className="text-on-surface-variant leading-relaxed">
                <strong>Gemini AI Assistant:</strong> Localize action descriptions and rewrite dialogues instantly.
              </p>
            </div>
            <div className="flex items-start gap-3 text-xs">
              <span className="material-symbols-outlined text-primary dark:text-primary-fixed-dim text-lg">check_circle</span>
              <p className="text-on-surface-variant leading-relaxed">
                <strong>Live Duet Mode:</strong> Simulate real-time editing and chat with virtual co-writers.
              </p>
            </div>
            <div className="flex items-start gap-3 text-xs">
              <span className="material-symbols-outlined text-primary dark:text-primary-fixed-dim text-lg">check_circle</span>
              <p className="text-on-surface-variant leading-relaxed">
                <strong>Unlimited Workspace:</strong> Create, save, and sync as many screenplays as you want.
              </p>
            </div>
          </div>

          {error && (
            <div className="bg-red-100/30 border border-error text-error p-3 rounded-lg text-xs leading-relaxed">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-[10px] font-bold text-secondary uppercase tracking-widest">Select Payment Method (Sandbox)</h4>
            <div className="flex items-center gap-3 p-4 rounded-xl border border-primary/20 bg-white/40 dark:bg-white/5">
              <span className="material-symbols-outlined text-primary text-xl">payments</span>
              <div>
                <strong className="text-xs text-on-surface">Razorpay Sandbox Mode</strong>
                <p className="text-[10px] text-secondary/60">Simulate instant payment verification</p>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <footer className="p-6 border-t border-outline-variant/10 flex justify-between gap-3 bg-white/10">
          <button 
            onClick={() => handlePaymentSubmit('FAILED')}
            disabled={loading}
            className="flex-1 h-12 bg-red-500/10 text-red-600 rounded-lg text-xs font-bold hover:bg-red-500/20 active:scale-95 transition-all"
          >
            Simulate Failure
          </button>
          <button 
            onClick={() => handlePaymentSubmit('SUCCESS')}
            disabled={loading}
            className="flex-1 h-12 bg-primary text-white rounded-lg text-xs font-bold hover:shadow-lg active:scale-95 transition-all"
          >
            {loading ? 'Processing...' : 'Simulate Success'}
          </button>
        </footer>

      </div>
    </div>
  );
};
export default RazorpayModal;
