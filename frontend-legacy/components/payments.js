// @ts-nocheck
import { loadTransactions } from './transactions.js';
import { ALERT_MESSAGES } from '../constants/messages.js';
export function initPayments(appState) {
    const closeRzpModal = document.getElementById('close-rzp-modal');
    const btnRzpSuccess = document.getElementById('btn-rzp-success');
    const btnRzpFail = document.getElementById('btn-rzp-fail');
    if (closeRzpModal)
        closeRzpModal.addEventListener('click', closeRazorpayModal);
    if (btnRzpSuccess)
        btnRzpSuccess.addEventListener('click', () => handlePayment('SUCCESS', appState));
    if (btnRzpFail)
        btnRzpFail.addEventListener('click', () => handlePayment('FAILED', appState));
    window.openRazorpayModal = openRazorpayModal;
}
export function openRazorpayModal() {
    const rzpModal = document.getElementById('razorpay-modal');
    const rzpError = document.getElementById('rzp-error');
    if (rzpError)
        rzpError.classList.add('hidden');
    if (rzpModal)
        rzpModal.classList.add('active');
}
export function closeRazorpayModal() {
    const rzpModal = document.getElementById('razorpay-modal');
    if (rzpModal)
        rzpModal.classList.remove('active');
}
export function checkPremiumOrPrompt(appState, callback) {
    if (appState.isPremium) {
        callback();
    }
    else {
        openRazorpayModal();
    }
}
async function handlePayment(status, appState) {
    const paymentId = 'pay_' + Math.random().toString(36).substring(2, 11);
    const orderId = 'order_' + Math.random().toString(36).substring(2, 11);
    const amount = 49900; // ₹499 in paisa
    const method = Math.random() > 0.5 ? 'UPI' : 'Card';
    const rzpError = document.getElementById('rzp-error');
    try {
        const res = await fetch('/api/payments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId, orderId, amount, status, method })
        });
        if (res.ok) {
            if (status === 'SUCCESS') {
                appState.isPremium = true;
                closeRazorpayModal();
                alert(ALERT_MESSAGES.PREMIUM_UNLOCKED);
                if (appState.activeView === 'transactions') {
                    loadTransactions();
                }
            }
            else {
                if (rzpError) {
                    rzpError.innerText = 'Payment Failed. Simulator returned status: FAILED.';
                    rzpError.classList.remove('hidden');
                }
            }
        }
        else {
            if (rzpError) {
                rzpError.innerText = 'Payment Simulator server connection error.';
                rzpError.classList.remove('hidden');
            }
        }
    }
    catch (err) {
        if (rzpError) {
            rzpError.innerText = 'Network error contacting simulator.';
            rzpError.classList.remove('hidden');
        }
    }
}
