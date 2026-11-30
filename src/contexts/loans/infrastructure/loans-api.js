export function createLoansApi(http) {
  return {
    list: signal => http.list('/loans', {}, signal),
    detail: (id, signal) => http.request('/loans/' + encodeURIComponent(id), { signal }),
    register: body => http.request('/loans', { method: 'POST', body }),
  };
}
