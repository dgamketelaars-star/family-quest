// The players in the game, in display order.
//
// `name` is shown in the app AND is how each player is stored in Supabase
// (players.name, daily_answers.user_name, coin_events.player_name), so it must
// match those rows exactly. `key` is only used inside the page (element ids and
// the daily limits kept in this browser).
window.FAMILY_PLAYERS = [
  { key: "mother", name: "Mother", image: "mother.png" },
  { key: "father", name: "Father", image: "father.png" },
  { key: "child1", name: "Child1", image: "child1.png" },
  { key: "child2", name: "Child2", image: "child2.png" }
];
