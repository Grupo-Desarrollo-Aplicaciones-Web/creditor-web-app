export function createIdentityApi(http) {
  const authenticate = (action, body) => http.request('/auth/' + action,
    { method: 'POST', body, anonymous: true });
  return {
    login: body => authenticate('login', body),
    register: body => authenticate('register', body),
  };
}
