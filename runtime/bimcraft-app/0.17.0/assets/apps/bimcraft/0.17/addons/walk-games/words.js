/* SPDX-License-Identifier: Apache-2.0 */
// The words of the two games. The English stands here until they are in this add-on's lang/en.json (a translator note beside each).
export const WORDS = {
  // translator: name of a game: keys lie about in the rooms and whoever collects most wins
  'keys.name': 'Find the keys',
  // translator: one line that says how to play "Find the keys"
  'keys.how': 'Walk onto the keys in the rooms. Others are collecting too. Most keys after three minutes wins.',
  // translator: shown to everyone; "{name}" picked up a key, "{n}" keys are left
  'keys.got': '{name} found a key. {n} left.',
  // translator: the name of a game: one character chases the players
  'tag.name': 'Tag',
  // translator: one line that says how to play "Tag"
  'tag.how': 'Keep away from the red one. Caught: you stand still for five seconds and lose a point. Touch the others for a point. Two minutes.',
  // translator: the name of the computer-run character that chases
  'tag.it': 'It',
  // translator: shown to everyone when the chaser catches "{name}"
  'tag.caught': '{name} was caught!',
  // translator: shown to everyone when "{name}" catches another character "{other}"
  'tag.touch': '{name} caught {other}.',
};
