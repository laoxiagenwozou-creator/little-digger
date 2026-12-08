// Indices are shared with MATERIALS and LEVELS in the game model.
const EDU_MATERIALS = [
  ['forest soil', '森林土', '#996742', 'soil'],
  ['red clay', '红黏土', '#ba644a', 'clay'],
  ['golden sand', '金砂', '#d9ae4f', 'sand'],
  ['snow block', '雪块', '#95c9df', 'snow'],
  ['garden soil', '花泥', '#82974e', 'soil'],
  ['pebbles', '卵石', '#84959c', 'stones']
].map(([en, zh, color, shortEn]) => ({en, zh, color, shortEn}));

const EDU_LEVELS = [
  ['pine forest', 'ranger cabin', 'Tall pine trees!', 'Build a cabin!'],
  ['river bend', 'watermill', 'Watch the otters!', 'Spin the wheel!'],
  ['sand dunes', 'dome house', 'Soft golden sand!', 'Round roof up!'],
  ['snowy valley', 'igloo', 'Catch a snowflake!', 'Stack the snow!'],
  ['mushroom meadow', 'mushroom house', 'Spot a mushroom!', 'A red roof!'],
  ['starry shore', 'lighthouse', 'Stars by the sea!', 'Shine the light!'],
  ['brick street', 'fire station', 'Follow the street!', 'Park the firetruck!'],
  ['tree-lined street', 'police station', 'Look up high!', 'Ready to help!'],
  ['maple grove', 'train station', 'Red maple leaves!', 'All aboard!'],
  ['flower garden', 'hospital', 'Smell the flowers!', 'Help a friend!'],
  ['coral bay', 'aquarium', 'Waves roll in!', 'Watch the fish!'],
  ['fossil canyon', 'dinosaur museum', 'Find a fossil!', 'Look at dinosaurs!'],
  ['ginkgo park', 'treehouse library', 'Golden leaves fall!', 'Read up high!'],
  ['fountain square', 'clock tower', 'Splashing water!', 'Tick tock!'],
  ['mountaintop', 'observatory', 'Touch the clouds!', 'Find a star!'],
  ['wooded hills', 'rescue center', 'Climb the hill!', 'Help is here!'],
  ['backyard', 'puppet theater', 'Play outside!', 'Showtime for puppets!'],
  ['woodland creek', 'campsite', 'Hop across stones!', 'Pitch a tent!'],
  ['street market', 'ice cream shop', 'So many colors!', 'Pick a scoop!'],
  ['pine woods', 'forest preschool', 'Follow the trail!', 'Come and play!'],
  ['lotus pond', 'pond stage', 'Floating pink flowers!', 'Make some music!'],
  ['pine hills', 'post office', 'Gather pine cones!', 'Mail a letter!'],
  ['rainy meadow', 'playground', 'Find a puddle!', 'Jump in boots!'],
  ['breezy hill', 'kite shop', 'Feel the breeze!', 'Fly a kite!'],
  ['coral reef', 'sea clinic', 'Tiny fish swim!', 'Help sea friends!'],
  ['deep sea', 'shell lab', 'Deep blue water!', 'Explore together!'],
  ['dinosaur valley', 'dinosaur nursery', 'Big dino footprints!', 'Keep eggs warm!'],
  ['bamboo creek', 'bamboo bridge', 'Green bamboo grows!', 'Cross the bridge!'],
  ['desert oasis', 'windmill', 'Water in sand!', 'Catch the wind!'],
  ['volcanic valley', 'hot spring bath', 'Warm black rocks!', 'Warm water bubbles!'],
  ['snowy ridge', 'cable car station', 'Snowy peaks sparkle!', 'Ride up high!'],
  ['rainforest', 'butterfly house', 'Raindrops on leaves!', 'Watch wings flutter!'],
  ['tidal canal', 'boat lock', 'Water flows past!', 'Lift the boat!'],
  ['cloud island', 'balloon port', 'Fluffy pink clouds!', 'Up we go!'],
  ['polar night', 'weather station', 'Northern lights glow!', 'Measure the wind!'],
  ['moon plain', 'moon base', 'Dusty moon rocks!', 'Wake the rover!']
].map(([env, home, envPhrase, homePhrase]) => ({env, home, envPhrase, homePhrase}));

const EDU_NUMBERS = ['zero','one','two','three','four','five','six','seven','eight','nine','ten',
  'eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const EDU_PROMPTS = {
  build: home => `Let's build the ${home}!`,
  full: 'Full! Go build!',
  last: 'One more!',
  done: 'Great building!',
  sum: (a,b,c) => `${a} plus ${b} makes ${c}!`
};
