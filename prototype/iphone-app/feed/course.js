const BY_HOUR = [[5, "Late night"], [11, "Breakfast"], [15, "Lunch"], [17, "Snacks"], [22, "Dinner"], [24, "Late night"]];
export const COURSES = ["Breakfast", "Lunch", "Snacks", "Dinner", "Late night", "Drinks", "Dessert"];

export const course = (dish) => dish.course || (dish.isDrink ? "Drinks" : BY_HOUR.find(([until]) => new Date(dish.at).getHours() < until)[1]);
