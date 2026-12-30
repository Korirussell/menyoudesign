export const MINE = { id: "f4", who: "me", course: "Dinner", name: "Pesto and way too much cheese", photo: "pasta_pesto", homemade: true, says: "the cheese lid fell off and I decided it was a choice", bites: [], talk: [], things: [{ kind: "place", name: "homemade" }] };

export const DISHES = [
  { id: "f2", who: "dee", course: "Dessert", name: "Strawberry cake, day two", photo: "cake_strawberry", homemade: true, says: "it's better on day two. I said what I said. come get a slice before I finish it", bites: ["ben", "noor", "sam", "cam"],
    talk: [[["noor", "the strawberries are lined up like a class photo", "voice"], ["dee", "I used a RULER"]], [["sam", "how is there still any left?", "voice"], ["dee", "because I hid it from you, Sam"], ["sam", "fair. very fair"]]] },
  { id: "f3", who: "tre", name: "Garlic ramen", photo: "ramen_garlic", says: "forty minute line. forty! and I would do it again tomorrow", passes: ["sam"], bites: ["cam", "ben", "dee"],
    things: [{ kind: "place", name: "Kizuna Ramen" }, { kind: "photo", faces: ["tre", "ben", "noor"], caption: "we ordered two" }],
    talk: [[["ben", "two eggs? who do you know in there", "voice"], ["tre", "you just ask nicely..."]], [["noor", "you went WITHOUT me?", "voice"], ["tre", "you said you were studying!"], ["noor", "I was studying the menu"]]] },
  { id: "f5", who: "noor", name: "Tacos in the car", photo: "tacos_paper", says: "I'm parked. the windows are fogged. nobody talk to me for ten minutes", passes: ["cam"], bites: ["tre", "ben", "sam"],
    things: [{ kind: "place", name: "The truck on 5th" }, { kind: "receipt", total: "$9" }],
    talk: [[["tre", "the green salsa or the red one?"], ["noor", "BOTH. always both"]], [["sam", "your steering wheel is never going to be the same", "voice"]]] },
  { id: "f12", who: "cam", name: "Iced tea, extra garden", photo: "drink_iced_tea", drink: true, homemade: true, says: "the mint plant is bald now. it was worth it", passes: ["sam"], bites: ["noor", "tre", "dee"],
    talk: [[["noor", "is that a drink or a houseplant?"], ["cam", "it's a drink with a view"]], [["tre", "I just bit a glass for you", "voice"]]] },
  { id: "f6", who: "cam", name: "Kimchi noodles", photo: "ramen_kimchi", homemade: true, says: "ok it's a packet. but I put an EGG in it, so it's cooking", passes: ["tre"], bites: ["ben", "dee"],
    talk: [[["ben", "that's cooking. I'll allow it", "voice"], ["dee", "the judge has spoken"], ["cam", "thank you, your honor"]]] },
  { id: "f8", who: "tre", name: "Fried dumplings", photo: "dumplings_fried", says: "auntie said take some home. I ate them in the driveway", bites: ["dee", "cam", "noor", "sam", "ben", "me"], cleanIn: 19,
    things: [{ kind: "place", name: "my auntie's" }, { kind: "photo", faces: ["tre", "cam", "dee", "sam"], caption: "auntie took this" }],
    talk: [[["dee", "does your auntie want another nephew?"], ["tre", "she already asks about you"]], [["cam", "ten out of ten and I only saw the photo", "voice"]]] },
  { id: "f10", who: "ben", name: "Pancakes, first try", photo: "pancakes_ugly", homemade: true, says: "one is a circle. one is... Ohio?", bites: ["cam", "tre", "noor"],
    talk: [[["cam", "that is DEFINITELY Ohio", "voice"], ["tre", "I'd eat Ohio"], ["ben", "nobody has ever said that before"]]] },
  { id: "f9", who: "dee", name: "Carrot cake for breakfast", photo: "cake_carrot", course: "Breakfast", says: "carrots are a vegetable. this is a balanced breakfast", passes: ["tre"], bites: ["sam", "ben"], things: [{ kind: "place", name: "Juniper Cafe" }, { kind: "receipt", from: "Juniper", total: "$13" }],
    talk: [[["sam", "so by that logic I'm a salad guy", "voice"], ["dee", "you've always been a salad guy"]]] },
  { id: "f14", who: "ben", name: "Burger, then fries, then regret", photo: "burger_fries", says: "I ordered the small. this was the small", bites: ["dee", "sam", "tre"], things: [{ kind: "place", name: "Big Al's" }, { kind: "receipt", total: "$14" }],
    talk: [[["dee", "what does the large come with, a doctor?"], ["ben", "a nap"]]] },
  { id: "f11", who: "noor", name: "Leftover butter noodles", photo: "pasta_butter", homemade: true, passes: ["cam"], bites: ["sam"], talk: [] },
  { ...MINE, bites: ["cam", "ben", "noor", "dee"], talk: [[["ben", "way too much cheese isn't a thing", "voice"]], [["dee", "make this again and call me"]]] },
  { id: "f15", who: "me", course: "Lunch", name: "Pan quesadilla", photo: "quesadilla_pan", homemade: true, says: "I flipped it with my hand like a chef. I am not a chef. ow", bites: ["sam", "tre"], talk: [[["sam", "is there one for me", "voice"]]] }
];

export const TICKETS = [
  { dish: "f4", who: ["dee", "ben", "noor"] },
  { dish: "f15", who: ["sam"] },
  { dish: "f12", who: ["me", "noor"] }
];
export const TALLIES = { me: [5, 4, 1, 2], ben: [5, 3, 1, 0], cam: [3, 2, 0, 1], dee: [6, 5, 3, 7], tre: [9, 5, 3, 0], noor: [7, 5, 1, 1], sam: [3, 1, 0, 0] };
export const WISHES = [{ place: "Juniper Cafe", dish: "f9" }, { place: "The truck on 5th", dish: "f5" }];

export const LATER = [
  { id: "f1", who: "ben", name: "Midnight smash burger", photo: "burger_box", homemade: true, says: "I was going to bed. then I remembered we had cheese. so here we are!", bites: [], talk: [] },
  { id: "f13", who: "noor", name: "Banana pancakes, round two", photo: "pancakes_banana", homemade: true, says: "round one is in the trash. we don't talk about round one", bites: [], talk: [] },
  { id: "f7", who: "sam", name: "Taco salad", photo: "taco_salad", says: "I said I'd eat a salad this week. there's a taco on it. it counts!", bites: [], things: [{ kind: "place", name: "Campus food court" }], talk: [] }
];

export const SAYINGS = {
  praise: ["ok wait, who taught you this??", "save me a plate next time", "this looks UNREAL", "i can smell it from here...", "10/10 no notes", "you made this?! in OUR kitchen?", "hmm... needs hot sauce", "i licked the screen"],
  cheers: ["ok i need the recipe", "one sip and it's GONE", "that's so refreshing...", "what is IN this?!", "make me one next time"],
  thanks: ["haha thank you chef!", "come over next time, there's more", "WAIT you really think so?", "ok but it was my first try...", "says the one who burns toast"],
  replies: ["fair enough", "haha ok ok", "deal!", "prove it...", "i'm coming over RIGHT NOW"]
};
