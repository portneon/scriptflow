// @ts-nocheck
export async function loadTransactions() {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody)
        return;
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center;"><i class="fa-solid fa-spinner fa-spin"></i> Loading transactions...</td></tr>`;
    try {
        const res = await fetch('/api/transactions');
        if (res.ok) {
            const transactions = await res.json();
            renderTransactionsTable(transactions);
        }
        else {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--accent-danger);">Failed to load transactions.</td></tr>`;
        }
    }
    catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--accent-danger);">Network error loading transactions.</td></tr>`;
    }
}
export function renderTransactionsTable(transactions) {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody)
        return;
    tbody.innerHTML = '';
    if (transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No transactions found.</td></tr>`;
        return;
    }
    transactions.forEach(t => {
        const row = document.createElement('tr');
        const date = new Date(t.created_at).toLocaleString();
        const amountFormatted = `₹${(t.amount / 100).toFixed(2)}`;
        const statusClass = t.status === 'SUCCESS' ? 'success' : 'failed';
        const statusText = t.status === 'SUCCESS' ? 'Success' : 'Failed';
        row.innerHTML = `
      <td>${date}</td>
      <td><code>${t.paymentId}</code></td>
      <td><code>${t.orderId}</code></td>
      <td>${t.method}</td>
      <td><strong>${amountFormatted}</strong></td>
      <td><span class="status-badge ${statusClass}">${statusText}</span></td>
    `;
        tbody.appendChild(row);
    });
}
