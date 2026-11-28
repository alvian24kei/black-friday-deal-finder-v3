// Deal Beacon v3 — verdicts and discount maths.
//
// A verdict is the honest signal the bounty asks for: it tells a true
// low from a routine or inflated sale. The discount is never typed in:
// every card computes it from the sale price and the usual price, so the
// percentage always matches the two prices.
//
// Verdict scale:
//   best    — lowest price ever seen, confirmed by the source
//   hot     — 50% or more off
//   strong  — 30–49% off
//   good    — 20–29% off
//   routine — 10–19% off
//   modest  — under 10% off
// The deal data carries the verdict the agent assigned when it checked
// the price; these helpers only render it and compute the numbers.

export const VERDICT_LABELS = {
  best: "Best ever",
  hot: "Hot",
  strong: "Strong",
  good: "Good",
  routine: "Routine",
  modest: "Modest",
};

export function discountPct(deal) {
  if (!deal.was || deal.was <= 0) return 0;
  return Math.round(((deal.was - deal.price) / deal.was) * 100);
}

export function saving(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

export function money(amount) {
  return "$" + amount.toLocaleString("en-US", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function verdictRank(deal) {
  return { best: 0, hot: 1, strong: 2, good: 3, routine: 4, modest: 5 }[deal.verdict] ?? 5;
}
