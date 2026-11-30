const sum = values => values.reduce((total, n) => total + n, 0);

export const paidAmount = (data, id) => sum(data.applications.filter(a => a.obligationId === id).map(a => a.cents));
export const remaining = (data, obligation) => obligation.totalCents - paidAmount(data, obligation.id);
