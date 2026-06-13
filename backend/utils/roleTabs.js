/** Dashboard tab visibility by user category: 1 Exchanger, 2 Tutor, 3 Learner */
const TAB_VISIBILITY = {
  overview: [1, 2, 3],
  skills: [1, 2, 3],
  discover: [1, 2, 3],
  explore: [1, 2, 3],
  requests: [1, 3],
  paid: [1, 2, 3],
  wishlist: [2, 3],
  messages: [1, 2, 3],
  reviews: [1, 2, 3],
  earnings: [2],
  progress: [1, 2, 3],
};

function tabsForCategory(category) {
  const cat = Number(category) || 3;
  return Object.entries(TAB_VISIBILITY)
    .filter(([, cats]) => cats.includes(cat))
    .map(([id]) => id);
}

module.exports = { TAB_VISIBILITY, tabsForCategory };
