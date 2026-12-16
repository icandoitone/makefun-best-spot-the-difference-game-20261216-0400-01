// The three conservatory rooms and where their differences hide.
// Coordinates are panel-local: each picture is 600 x 500. A difference is
// drawn one way in the left picture and another way in the right picture
// by paint.js; this file only names the spot and how generous a click is.

export const PANEL_W = 600;
export const PANEL_H = 500;

export const SCENES = [
  {
    id: "dawn",
    name: "I · The Dawn Glasshouse",
    subtitle: "Morning light, warm brass, five things out of place",
    seconds: 90,
    hints: 3,
    differences: [
      { id: "sun", x: 104, y: 88, r: 52, label: "The sun shrank and blushed" },
      { id: "butterfly", x: 452, y: 146, r: 44, label: "The butterfly changed its wings" },
      { id: "clock", x: 512, y: 92, r: 46, label: "The clock tells a different hour" },
      { id: "tulips", x: 96, y: 408, r: 52, label: "A yellow tulip is missing" },
      { id: "teapot", x: 306, y: 392, r: 54, label: "The teapot was repainted" },
    ],
  },
  {
    id: "orchid",
    name: "II · The Orchid Gallery",
    subtitle: "Seven quiet changes among the blooms",
    seconds: 110,
    hints: 3,
    differences: [
      { id: "lantern", x: 112, y: 118, r: 48, label: "The hanging lantern went out" },
      { id: "bird", x: 336, y: 128, r: 44, label: "The little bird flew away" },
      { id: "gear-gem", x: 486, y: 142, r: 50, label: "The gear's ruby became a sapphire" },
      { id: "orchid", x: 238, y: 292, r: 54, label: "One orchid bloom turned white" },
      { id: "books", x: 516, y: 348, r: 48, label: "The top book lost its red cover" },
      { id: "koi", x: 168, y: 448, r: 52, label: "The orange koi slipped away" },
      { id: "cat", x: 424, y: 428, r: 56, label: "The cat left its cushion" },
    ],
  },
  {
    id: "orrery",
    name: "III · The Midnight Orrery",
    subtitle: "Nine differences under a turning brass sky",
    seconds: 130,
    hints: 3,
    differences: [
      { id: "moon", x: 104, y: 92, r: 50, label: "The full moon waned to a crescent" },
      { id: "comet", x: 330, y: 78, r: 52, label: "The comet's tail flipped" },
      { id: "saturn", x: 478, y: 112, r: 54, label: "Saturn lost its ring" },
      { id: "constellation", x: 216, y: 168, r: 46, label: "A star joined the constellation" },
      { id: "owl", x: 532, y: 272, r: 46, label: "The owl closed its eyes" },
      { id: "telescope", x: 292, y: 378, r: 56, label: "The telescope swung to a new star" },
      { id: "candles", x: 128, y: 404, r: 50, label: "One candle flame went out" },
      { id: "globe", x: 438, y: 424, r: 50, label: "An island vanished from the globe" },
      { id: "banner", x: 300, y: 212, r: 46, label: "The banner changed its colours" },
    ],
  },
];

export const RANKS = [
  { min: 5200, title: "Master of the Conservatory", note: "Not a leaf moved without you noticing." },
  { min: 4200, title: "Chief Gardener", note: "The brass gears turn in your honour." },
  { min: 3200, title: "Keen-Eyed Keeper", note: "Only the shyest differences escaped you." },
  { min: 2200, title: "Glasshouse Apprentice", note: "A fine eye, still sharpening." },
  { min: 0, title: "Wandering Visitor", note: "The conservatory keeps some of its secrets." },
];

export function rankFor(score) {
  return RANKS.find((rank) => score >= rank.min) || RANKS[RANKS.length - 1];
}
