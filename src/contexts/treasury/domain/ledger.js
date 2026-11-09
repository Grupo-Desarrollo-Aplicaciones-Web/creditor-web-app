const sum = values => values.reduce((total, n) => total + n, 0);

export const accountBalance = (data, id) => sum(data.movements.filter(m => m.accountId === id).map(m => m.signedCents));
export const ownerBalance = (data, accountId, ownerId) => sum(data.movements.filter(m => m.accountId === accountId).flatMap(m => m.allocations.filter(a => a.ownerId === ownerId).map(a => Math.sign(m.signedCents) * a.cents)));
export const unassigned = movement => Math.abs(movement.signedCents) - sum(movement.allocations.map(a => a.cents));
