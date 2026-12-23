export const heatOf = (review) => review.comebacks.length * 100 + (review.reaction ? 50 : 0) + review.text.length;
