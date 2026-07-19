export function fmt(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR",
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function initials(name = "") {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m <  1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d <  7) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString("en-IN");
}

// Greedy debt simplification — fewest transactions to zero everyone out
export function simplifyDebts(balances) {
  const creditors = [];
  const debtors   = [];
  Object.entries(balances).forEach(([name, val]) => {
    if (val >  0.01) creditors.push({ name, amount:  val });
    if (val < -0.01) debtors.push({ name, amount: -val });
  });
  const transactions = [];
  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort((a, b) => b.amount - a.amount);
    debtors.sort((a, b) => b.amount - a.amount);
    const creditor = creditors[0];
    const debtor   = debtors[0];
    const payment  = Math.round(Math.min(creditor.amount, debtor.amount) * 100) / 100;
    if (payment > 0) transactions.push({ from: debtor.name, to: creditor.name, amount: payment });
    creditor.amount -= payment;
    debtor.amount   -= payment;
    if (creditor.amount < 0.01) creditors.shift();
    if (debtor.amount   < 0.01) debtors.shift();
  }
  return transactions;
}
