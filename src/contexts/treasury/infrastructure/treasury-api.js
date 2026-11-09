export function createTreasuryApi(http) {
  const path = '/treasury';
  const post = (route, body) => http.request(path + route, { method: 'POST', body });
  const movementPath = accountId => '/accounts/' + encodeURIComponent(accountId) + '/movements';
  return {
    parties: signal => http.list(path + '/parties', {}, signal),
    accounts: signal => http.list(path + '/accounts', {}, signal),
    projects: signal => http.list(path + '/projects', {}, signal),
    funds: signal => http.request(path + '/funds', { signal }),
    projectSummary: (id, signal) => http.request(path + '/projects/' + encodeURIComponent(id) + '/summary', { signal }),
    movements: (accountId, signal) => http.list(path + movementPath(accountId), {}, signal),
    registerParty: draft => post('/parties', draft),
    registerAccount: draft => post('/accounts', draft),
    registerProject: draft => post('/projects', draft),
    recordMovement: (accountId, draft) => post(movementPath(accountId), draft),
    appendAllocations: (accountId, movementId, draft) =>
      post(movementPath(accountId) + '/' + encodeURIComponent(movementId) + '/allocations', draft),
  };
}
