// Initial scaling factors for Pokemon models
const pokemonScales = {
  // ID: [x, y, z] scale - adjusted for better visibility
  1: [1.0, 1.0, 1.0], // Bulbasaur - standard size
  25: [0.8, 0.8, 0.8], // Pikachu - increase from 0.3 to 0.8
  143: [1.2, 1.2, 1.2], // Snorlax - larger
  150: [1.0, 1.0, 1.0], // Mewtwo - standard size
  151: [0.8, 0.8, 0.8], // Mew - increase from 0.3 to 0.8

  // Smaller Pokémon need larger scales
  10: [0.9, 0.9, 0.9], // Caterpie
  13: [0.9, 0.9, 0.9], // Weedle
  16: [0.9, 0.9, 0.9], // Pidgey
  19: [0.9, 0.9, 0.9], // Rattata
  39: [0.9, 0.9, 0.9], // Jigglypuff
  172: [0.8, 0.8, 0.8], // Pichu
  95: [40, 40, 40], // Onix
  96: [0.02, 0.02, 0.02], // Drowzee
  97: [0.02, 0.02, 0.02], // Hypno
};

export default pokemonScales; 