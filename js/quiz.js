// Pure quiz rules: option order and questions that come back after a wrong answer.
export function shuffledOrder(length, random = Math.random) {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const same = (a, b) => a.level === b.level && a.session === b.session && a.q === b.q;

/** The comeback list after one answer: right removes the question, wrong sends it to the back. */
export function recordAnswer(review, level, session, q, right) {
  const item = { level, session, q };
  const rest = review.filter((r) => !same(r, item));
  return right ? rest : [...rest, item];
}

export const dueReviews = (review, level, session, max = 2) =>
  review.filter((r) => r.level === level && r.session !== session).slice(0, max);
