export function createPayablesApi(http) {
  const purchasePath = id => '/purchases/' + encodeURIComponent(id);
  const paymentsPath = id => purchasePath(id) + '/payments';
  const post = (path, body) => http.request(path, { method: 'POST', body });

  return {
    suppliers: signal => http.list('/suppliers', {}, signal),
    purchases: signal => http.list('/purchases', {}, signal),
    payments: (id, signal) => http.list(paymentsPath(id), {}, signal),
    registerSupplier: form => post('/suppliers', form),
    registerPurchase: form => post('/purchases', form),
    recordPayment: (id, form) => post(paymentsPath(id), form),
    exportPurchases: () => http.request('/purchases/export', { format: 'file' }),
    document(purchaseId, paymentId, file) {
      const path = paymentId ? paymentsPath(purchaseId) + '/' + encodeURIComponent(paymentId) + '/voucher'
        : purchasePath(purchaseId) + '/receipt';
      if (!file) return http.request(path, { format: 'file' });
      const body = new FormData();
      body.set('file', file);
      return post(path, body);
    },
  };
}
