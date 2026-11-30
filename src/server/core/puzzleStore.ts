import { reddit, redis, type Post } from '@devvit/web/server';
import { STAGE1_ATTEMPT_CAP } from '../../shared/gameConfig';
import {
  formatSubreddit,
  getDailyPuzzleIndex,
  getFlairTier,
  getStarsForElapsedMs,
  getTodayPuzzleId,
  shuffleWithSeed,
} from '../../shared/gameTypes';
import type {
  FlairTier,
  GameScore,
  GameSession,
  GameState,
  PublicGameSession,
  Puzzle,
  PuzzlePost,
  Stage2Answer,
} from '../../shared/gameTypes';

export { getDailyPuzzleIndex, getTodayPuzzleId };

const KEYS = {
  PUZZLE: 'puzzle:',
  PUZZLE_VERSION: 'puzzles:version',
  PUZZLE_THUMBNAILS: 'puzzles:thumbnails',
  LAST_SEED_ATTEMPT: 'puzzles:lastSeedAttempt',
  SESSION: 'session:',
  STREAK: 'streak:',
  PLAYED: 'played:',
  LAST_COMPLETED: 'lastCompleted:',
  TOTAL_COMPLETED: 'totalCompleted:',
  LIFETIME_STARS: 'lifetimeStars:',
  USER_PUZZLE: 'userPuzzle:',
  USER_SEEN_PUZZLES: 'userSeenPuzzles:',
} as const;

const DEFAULT_PUZZLES: Puzzle[] = [
  {
    id: '2026-11-24',
    date: '2026-11-24',
    posts: [
      { id: 'p1', title: 'My sourdough starter finally doubled in 4 hours!', author: 'BreadBaker99', subreddit: 'Breadit', score: 2300, content: 'Starter more than doubled after a warm kitchen day. Feeding ratio was 1:1:1. Looking for timing advice before the overnight bake.', permalink: '/r/Breadit/comments/abc123' },
      { id: 'p2', title: 'Crumb shot & tangy funk: 75% hydration, cold retard 18h', author: 'FermentLover', subreddit: 'fermentation', score: 1800, content: 'Sharing the crumb from an overnight bake. 75% hydration, an 18-hour cold retard, and great sour tang from wild yeast.', permalink: '/r/fermentation/comments/def456' },
      { id: 'p3', title: 'Kveik yeast fermentation kicked off at 90°F in 3 hours', author: 'GrainBrewer', subreddit: 'Homebrewing', score: 2100, content: 'High-temp fermentation with Voss Kveik. Pitched at 90°F and krausen is already touching the airlock.', permalink: '/r/Homebrewing/comments/ghi789' },
      { id: 'p4', title: 'My Ender 3 prints perfect benchys now', author: 'PrintMaster', subreddit: '3Dprinting', score: 3200, content: 'After a week of calibration, the benchys finally came out clean. No stringing and the corners look sharp.', permalink: '/r/3Dprinting/comments/jkl012' },
      { id: 'p5', title: 'Bench power supply thermal cutoff after a long render', author: 'BenchTinkerer', subreddit: 'electronics', score: 900, content: 'Heatsink and fan curve checks after the supply shut down during an overnight render. The thermal cutoff tripped at 72°C.', permalink: '/r/electronics/comments/pqr678' },
    ],
    connection: {
      theme: 'Fermentation & Temperature Control',
      explanation: 'The three connected posts are all about managing living cultures and fermentation temperatures: sourdough levain, cold-retard wild fermentation, and high-temp brewing yeast.',
      hint: 'Think about active living micro-cultures and precise thermal control.',
      connectedPostIds: ['p1', 'p2', 'p3'],
      distractorPostIds: ['p4', 'p5'],
    },
    subredditQuestions: [
      { postId: 'p1', correctSubreddit: 'r/Breadit', options: ['r/Breadit', 'r/Baking', 'r/Sourdough'], description: 'The premier community for artisan breadmakers sharing levains, crusts, and flour techniques.' },
      { postId: 'p2', correctSubreddit: 'r/fermentation', options: ['r/fermentation', 'r/canning', 'r/Kombucha'], description: 'Wild fermentation enthusiasts exploring lacto-ferments, sourdough, and kombucha cultures.' },
      { postId: 'p3', correctSubreddit: 'r/Homebrewing', options: ['r/Homebrewing', 'r/beer', 'r/mead'], description: 'Craft brewers and zymurgists discussing yeast vitality, mash temps, and fermentation control.' },
    ],
  },
  {
    id: '2026-11-25',
    date: '2026-11-25',
    posts: [
      { id: 'p1', title: 'My new Japanese waterstone progression: 400 to 8000 grit', author: 'SharpEdge', subreddit: 'sharpening', score: 1200, content: 'Progression from 400 to 8000 grit. The chisel edge is now mirror polished and shaves hair cleanly.', permalink: '/r/sharpening/comments/aaa' },
      { id: 'p2', title: 'Finally got my bench chisel to mirror polish', author: 'WoodworkerJoe', subreddit: 'woodworking', score: 2100, content: 'Mirror finish on a chisel after a long session on waterstones. The burr finally disappeared completely.', permalink: '/r/woodworking/comments/bbb' },
      { id: 'p3', title: 'Testing hair-whittling edge on a 240mm gyuto', author: 'ChefBlade', subreddit: 'chefknives', score: 1750, content: 'Finished polishing the primary bevel and microbevel. Easily push-cuts through phonebook paper and whittles free-hanging hair.', permalink: '/r/chefknives/comments/ccc' },
      { id: 'p4', title: 'Rotring 600 vs 800 - the ultimate test', author: 'PenAddict', subreddit: 'pens', score: 1500, content: 'Rotring 600 versus 800 after a month of daily use. The knurling and weight feel completely different.', permalink: '/r/pens/comments/ddd' },
      { id: 'p5', title: 'Watchmaking: installing a hairspring balance', author: 'Horologist', subreddit: 'watchmaking', score: 900, content: 'Installing a replacement hairspring in a vintage movement. The balance wheel is finally beating evenly.', permalink: '/r/watchmaking/comments/eee' },
    ],
    connection: {
      theme: 'The Art of the Razor Edge',
      explanation: 'These three posts all explore extreme edge sharpening and abrasive polishing: whetstone progressions, wood chisel burr removal, and push-cutting kitchen blade bevels.',
      hint: 'Focus on abrasive stones, apex angles, and achieving shaving-sharp steel.',
      connectedPostIds: ['p1', 'p2', 'p3'],
      distractorPostIds: ['p4', 'p5'],
    },
    subredditQuestions: [
      { postId: 'p1', correctSubreddit: 'r/sharpening', options: ['r/sharpening', 'r/knives', 'r/blades'], description: 'Honing stones, strops, burrs, and apex angles for peak cutting sharpness.' },
      { postId: 'p2', correctSubreddit: 'r/woodworking', options: ['r/woodworking', 'r/carpentry', 'r/HandToolRescue'], description: 'Wood artisans, cabinetmakers, and traditional joiners tuning hand planes and chisels.' },
      { postId: 'p3', correctSubreddit: 'r/chefknives', options: ['r/chefknives', 'r/Chefit', 'r/Cooking'], description: 'Culinary cutlery collectors dedicated to Japanese blades, edge geometry, and steel hardness.' },
    ],
  },
  {
    id: '2026-11-26',
    date: '2026-11-26',
    posts: [
      { id: 'p1', title: 'Abandoned theater - nature taking over the stage', author: 'UrbexPhoto', subreddit: 'AbandonedPorn', score: 4500, content: 'Found this theater completely overtaken by vines. The stage is now a moss carpet and the balcony is unsafe.', permalink: '/r/AbandonedPorn/comments/ggg' },
      { id: 'p2', title: 'Vines consuming an old 19th-century factory', author: 'DecayHunter', subreddit: 'UrbanExploration', score: 2800, content: 'Old factory walls are disappearing under creepers. These were taken during an allowed urban exploration walk.', permalink: '/r/UrbanExploration/comments/hhh' },
      { id: 'p3', title: 'Moss carpet colonized a cracked city sidewalk', author: 'SidewalkBotanist', subreddit: 'moss', score: 1200, content: 'Moss colonized the cracks in a city sidewalk after weeks of rain. It looks like a tiny green map.', permalink: '/r/moss/comments/iii' },
      { id: 'p4', title: 'New bike lane markings downtown after repaving', author: 'CityMapper', subreddit: 'urbanplanning', score: 1200, content: 'Fresh green lanes and protected intersections appeared after the repaving project finished this week.', permalink: '/r/urbanplanning/comments/kkk' },
      { id: 'p5', title: 'Library restoration reveals original 1890s wallpaper', author: 'HistoricRooms', subreddit: 'Architecture', score: 900, content: 'Crews uncovered layered wallpaper behind a late-century bookshelf during an interior restoration.', permalink: '/r/Architecture/comments/lll' },
    ],
    connection: {
      theme: 'Urban Decay & Nature Reclaiming',
      explanation: 'Human-built places are slowly reclaimed by wild vegetation: an abandoned theater auditorium, a derelict industrial factory, and cracked urban pavement.',
      hint: 'Notice human architecture slowly surrendered back to wild flora and moss.',
      connectedPostIds: ['p1', 'p2', 'p3'],
      distractorPostIds: ['p4', 'p5'],
    },
    subredditQuestions: [
      { postId: 'p1', correctSubreddit: 'r/AbandonedPorn', options: ['r/AbandonedPorn', 'r/Decay', 'r/architecture'], description: 'Hauntingly beautiful photography of magnificent abandoned and forgotten architectural spaces.' },
      { postId: 'p2', correctSubreddit: 'r/UrbanExploration', options: ['r/UrbanExploration', 'r/RoofTopping', 'r/IndustrialArchaeology'], description: 'Adventurers and documentarians exploring decommissioned factories and historic ruins.' },
      { postId: 'p3', correctSubreddit: 'r/moss', options: ['r/moss', 'r/botany', 'r/NatureReclaims'], description: 'Admirers of bryophytes celebrating miniature emerald forests on stone and soil.' },
    ],
  },
  {
    id: '2026-11-27',
    date: '2026-11-27',
    posts: [
      { id: 'p1', title: 'First knife forged from a leaf spring - quench and temper done', author: 'SmithyStart', subreddit: 'Blacksmith', score: 2800, content: 'Forged a small hunting knife from an old leaf spring, normalized it twice, then quenched in warm oil and tempered it in the oven.', permalink: '/r/Blacksmith/comments/nnn' },
      { id: 'p2', title: 'Damascus billet: 1084 and 15N20 stacked and forge welded', author: 'LayerSmith', subreddit: 'Bladesmith', score: 3400, content: 'Stacked twelve layers of 1084 and 15N20, fluxed each heat, and drew the billet out by hand under the power hammer.', permalink: '/r/Bladesmith/comments/ooo' },
      { id: 'p3', title: 'Hand-forged axe head hung on a hickory handle', author: 'AnvilAcres', subreddit: 'Axecraft', score: 1900, content: 'Forged the eye with a drift, filed the cheeks, and hung the head with a wooden wedge and steel cross wedge.', permalink: '/r/Axecraft/comments/ppp' },
      { id: 'p4', title: 'Fountain pen nib smoothing and brass flossing results', author: 'NibMeister', subreddit: 'fountainpens', score: 1800, content: 'Smoothed a stubborn nib with mylar and brass sheets. It now writes wet without catching on the paper.', permalink: '/r/fountainpens/comments/qqq' },
      { id: 'p5', title: 'Learning finger tricks for 3x3 speedcubing', author: 'CubeDrills', subreddit: 'Cubing', score: 1500, content: 'Practicing trigger sequences and lookahead drills to cut my average down below 20 seconds.', permalink: '/r/Cubing/comments/rrr' },
    ],
    connection: {
      theme: 'Hammer, Anvil & Quench',
      explanation: 'All three posts shape glowing steel by hand: forging a knife from spring steel, forge-welding a layered Damascus billet, and drifting the eye of an axe head before heat treatment.',
      hint: 'Look for glowing steel, hammer marks, an anvil, and a final quench.',
      connectedPostIds: ['p1', 'p2', 'p3'],
      distractorPostIds: ['p4', 'p5'],
    },
    subredditQuestions: [
      { postId: 'p1', correctSubreddit: 'r/Blacksmith', options: ['r/Blacksmith', 'r/Bladesmith', 'r/metalworking'], description: 'Blacksmiths forging tools, hardware, and blades by hammer and anvil.' },
      { postId: 'p2', correctSubreddit: 'r/Bladesmith', options: ['r/Bladesmith', 'r/Blacksmith', 'r/knifemaking'], description: 'Bladesmiths forging Damascus billets, knife profiles, and heat treatments.' },
      { postId: 'p3', correctSubreddit: 'r/Axecraft', options: ['r/Axecraft', 'r/Bushcraft', 'r/Blacksmith'], description: 'Axe makers and users hanging heads, tuning edges, and restoring handles.' },
    ],
  },
  {
    id: '2026-11-28',
    date: '2026-11-28',
    posts: [
      { id: 'p1', title: 'Snowflake under microscope - stellar dendrite at 40x', author: 'SnowCrystals', subreddit: 'microscopy', score: 5200, content: 'Stellar dendrite snowflake captured under a microscope before it melted. The branching is almost perfect.', permalink: '/r/microscopy/comments/sss' },
      { id: 'p2', title: 'Butterfly iridescent wing scales at 500x magnification', author: 'WingWatcher', subreddit: 'Entomology', score: 3100, content: 'Butterfly wing scales at 500x. The ridges create the color even though the scales themselves are clear.', permalink: '/r/Entomology/comments/ttt' },
      { id: 'p3', title: 'Pollen grains under the scanning electron microscope', author: 'PollenCounter', subreddit: 'botany', score: 1800, content: 'A sample of wildflower pollen coated in gold and imaged at 2,000x. The spiky outer shells are species-specific.', permalink: '/r/botany/comments/uuu' },
      { id: 'p4', title: 'Aurora bands over a frozen lake', author: 'NorthSky', subreddit: 'EarthPorn', score: 7200, content: 'Green aurora ribbons reflected across the ice on a calm, clear night.', permalink: '/r/EarthPorn/comments/www' },
      { id: 'p5', title: 'Large format film scan of a city street', author: 'FilmScanner', subreddit: 'analog', score: 2100, content: 'A high-resolution scan of a 4x5 negative with tiny storefront lettering still readable.', permalink: '/r/analog/comments/vvv' },
    ],
    connection: {
      theme: 'Natural Patterns Under the Microscope',
      explanation: 'Magnification reveals repeating natural geometry that is invisible to the naked eye: branching snowflake dendrites, ridged butterfly wing scales, and sculpted pollen grain shells.',
      hint: 'All three are natural subjects photographed under high magnification.',
      connectedPostIds: ['p1', 'p2', 'p3'],
      distractorPostIds: ['p4', 'p5'],
    },
    subredditQuestions: [
      { postId: 'p1', correctSubreddit: 'r/microscopy', options: ['r/microscopy', 'r/MicroPorn', 'r/MacroPhotography'], description: 'Exploring the microscopic universe through light and electron lenses.' },
      { postId: 'p2', correctSubreddit: 'r/Entomology', options: ['r/Entomology', 'r/BiologyPorn', 'r/insects'], description: 'Scientists and insect enthusiasts studying micro-structures of arthropods.' },
      { postId: 'p3', correctSubreddit: 'r/botany', options: ['r/botany', 'r/microscopy', 'r/gardening'], description: 'Plant enthusiasts identifying species, pollen, and microscopic plant structures.' },
    ],
  },
  {
    id: '2026-11-29',
    date: '2026-11-29',
    posts: [
      { id: 'p1', title: 'Milky Way core over abandoned desert gas station', author: 'AstroNomad', subreddit: 'astrophotography', score: 6200, content: 'Milky Way over an abandoned gas station on a moonless night. 20-second exposure at f/2.8.', permalink: '/r/astrophotography/comments/yyy' },
      { id: 'p2', title: 'Light painting - orbital tool stencil in the dark', author: 'LightPainter', subreddit: 'lightpainting', score: 2800, content: 'Orbital light painting trial. Spinning a glowing tool while walking around the camera.', permalink: '/r/lightpainting/comments/zzz' },
      { id: 'p3', title: 'Star trail spiral over a desert arch - 3 hour exposure', author: 'StarTrails', subreddit: 'LandscapeAstro', score: 3400, content: 'Stacked 300 frames to build a clean star trail spiral around the north celestial pole while moonlight lit the arch.', permalink: '/r/LandscapeAstro/comments/aaaa' },
      { id: 'p4', title: 'Sunrise over a mountain ridge', author: 'TrailDawn', subreddit: 'EarthPorn', score: 8500, content: 'Golden light spilling over the ridge before the crowds arrived.', permalink: '/r/EarthPorn/comments/cccc' },
      { id: 'p5', title: 'Product photo lighting setup in a small studio', author: 'StudioLight', subreddit: 'photography', score: 2100, content: 'Softboxes and a reflector taped to a stand for a clean catalog shot.', permalink: '/r/photography/comments/dddd' },
    ],
    connection: {
      theme: 'Long Exposures After Dark',
      explanation: 'All three posts use long camera exposures to collect light after sunset: the Milky Way core, choreographed light painting, and stacked star trails.',
      hint: 'Every shot needs a long exposure to capture light after dark.',
      connectedPostIds: ['p1', 'p2', 'p3'],
      distractorPostIds: ['p4', 'p5'],
    },
    subredditQuestions: [
      { postId: 'p1', correctSubreddit: 'r/astrophotography', options: ['r/astrophotography', 'r/EarthPorn', 'r/SpacePorn'], description: 'Photographers capturing distant nebulae, galaxies, and celestial star fields.' },
      { postId: 'p2', correctSubreddit: 'r/lightpainting', options: ['r/lightpainting', 'r/ExposurePorn', 'r/nightphotography'], description: 'Long-exposure artists painting dazzling trails of light against night skies.' },
      { postId: 'p3', correctSubreddit: 'r/LandscapeAstro', options: ['r/LandscapeAstro', 'r/astrophotography', 'r/nightphotography'], description: 'Night-sky photographers pairing landscapes with stars and long exposures.' },
    ],
  },
  {
    id: '2026-11-30',
    date: '2026-11-30',
    posts: [
      { id: 'p1', title: '1920s Griswold waffle iron restoration & seasoning', author: 'CastIronChef', subreddit: 'castiron', score: 3800, content: 'Restored a 1920s waffle iron. Rebuilt the cord, stripped the rust, and reseasoned the plates.', permalink: '/r/castiron/comments/eeee' },
      { id: 'p2', title: 'Vintage tube stereo receiver brought back to life', author: 'AudiophileFix', subreddit: 'vintageaudio', score: 2200, content: 'Tube amp is alive again after replacing capacitors and cleaning the volume pots.', permalink: '/r/vintageaudio/comments/ffff' },
      { id: 'p3', title: 'Rebinding an 1850s family bible with archival linen', author: 'BookBinder', subreddit: 'bookbinding', score: 1500, content: 'Rebound an 1850s family bible with new linen hinges. The original boards survived nicely.', permalink: '/r/bookbinding/comments/gggg' },
      { id: 'p4', title: 'Calibrating a modern espresso machine', author: 'PressureTuner', subreddit: 'espresso', score: 1800, content: 'Dialed in the grinder and checked brew pressure on a machine that is less than a year old.', permalink: '/r/espresso/comments/hhhh' },
      { id: 'p5', title: 'Building a custom gaming PC with liquid cooling', author: 'NewBuild', subreddit: 'buildapc', score: 1200, content: 'Cable management and a first boot after assembling brand new parts.', permalink: '/r/buildapc/comments/jjjj' },
    ],
    connection: {
      theme: 'Bringing Antiques Back to Life',
      explanation: 'Careful historical restoration of vintage century-old mechanisms: cast iron waffle irons, glowing vacuum-tube receivers, and 1800s hand-bound leather books.',
      hint: 'Restoring historical relics from a bygone century to working order.',
      connectedPostIds: ['p1', 'p2', 'p3'],
      distractorPostIds: ['p4', 'p5'],
    },
    subredditQuestions: [
      { postId: 'p1', correctSubreddit: 'r/castiron', options: ['r/castiron', 'r/Restoration', 'r/Antiques'], description: 'Cast iron cookware collectors stripping rust and seasoning vintage pans.' },
      { postId: 'p2', correctSubreddit: 'r/vintageaudio', options: ['r/vintageaudio', 'r/audiophile', 'r/DIYAudio'], description: 'Hi-fi enthusiasts restoring vintage tube amplifiers and turntables.' },
      { postId: 'p3', correctSubreddit: 'r/bookbinding', options: ['r/bookbinding', 'r/Restoration', 'r/Calligraphy'], description: 'Archivists and binders restoring antique leather volumes and folios.' },
    ],
  },
];

type ThemeSeedPost = {
  title: string;
  author: string;
  subreddit: string;
  score: number;
  content: string;
  description?: string;
};

type ThemeSeed = {
  slug: string;
  theme: string;
  explanation: string;
  hint: string;
  connected: ThemeSeedPost[];
  distractors: ThemeSeedPost[];
};

const EXTRA_THEME_SEEDS: ThemeSeed[] = [
  {
    slug: 'miniature-worlds',
    theme: 'Miniature Model Worlds',
    explanation:
      'Hand-built scenes at tiny scale: a rain-soaked diorama alley, a lit dollhouse study, and a detailed model railway depot.',
    hint: 'Look for tiny hand-built scenes, scale models, and miniature details.',
    connected: [
      {
        title: 'Macro shot of a tiny rainy street diorama',
        author: 'MiniSceneMaker',
        subreddit: 'miniature',
        score: 4200,
        content:
          'Built a wet alley at 1:24 scale with a tiny streetlamp and reflections made from clear resin.',
        description: 'Builders sharing scale miniatures, dioramas, and tiny handmade scenery.',
      },
      {
        title: 'Handbuilt 1:12 scale miniature room with working lights',
        author: 'TinyRooms',
        subreddit: 'Dollhouse',
        score: 3100,
        content:
          'Finished a miniature study with working lamps, tiny books, and a tiny rug woven from thread.',
        description: 'Dollhouse hobbyists detailing rooms at miniature scale.',
      },
      {
        title: 'N-scale railway depot with hand-laid track and ballast',
        author: 'TinyTracks',
        subreddit: 'modeltrains',
        score: 2600,
        content:
          'Scratch-built a depot, laid the turnouts by hand, and weathered the ballast to match an old branch line.',
        description: 'Model railroaders building layouts, scenery, and scale rolling stock.',
      },
    ],
    distractors: [
      {
        title: 'My first 35mm film roll developed at home',
        author: 'FilmDevNewbie',
        subreddit: 'analog',
        score: 1800,
        content: 'Developer temp, agitation timing, and my first ever negatives.',
      },
      {
        title: 'Macro photo of water droplets on a spider web',
        author: 'DewDropLens',
        subreddit: 'macroPhotography',
        score: 2300,
        content: 'A close-focus shot of dew beads lining a web after a cool morning.',
      },
    ],
  },
  {
    slug: 'camera-revival',
    theme: 'Bringing Vintage Cameras Back',
    explanation:
      'Old cameras are brought back to life through seals, lens cleaning, and careful mechanical restoration.',
    hint: 'Think about repairing classic cameras, old lenses, and analog photography gear.',
    connected: [
      {
        title: 'Restored a 1960s rangefinder with new light seals',
        author: 'ShutterFix',
        subreddit: 'AnalogPhotography',
        score: 5200,
        content:
          'Replaced the light seals, cleaned the viewfinder, and ran a test roll through the rangefinder.',
        description: 'Analog photographers keeping film cameras and darkroom habits alive.',
      },
      {
        title: 'Cleaning fungus from an old 50mm lens',
        author: 'OpticsBench',
        subreddit: 'CameraRepair',
        score: 2900,
        content:
          'Carefully opened a vintage 50mm lens and removed fungal growth from the front element.',
        description: 'Camera technicians repairing shutters, lenses, and meter circuits.',
      },
      {
        title: 'My grandfather’s folding camera finally takes exposures',
        author: 'FamilyFilm',
        subreddit: 'vintage',
        score: 4100,
        content:
          'A 1930s folding camera now advances film and fires reliably after a full cleanup.',
        description: 'Collectors and restorers of vintage cameras and equipment.',
      },
    ],
    distractors: [
      {
        title: 'Building a custom mechanical keyboard from scratch',
        author: 'KeyBuilder',
        subreddit: 'MechanicalKeyboards',
        score: 3500,
        content: 'A full custom build with lubed switches and a brass plate.',
      },
      {
        title: 'Darkroom print from a modern digital negative',
        author: 'PrintMaker',
        subreddit: 'Darkroom',
        score: 1600,
        content: 'Making an enlarged negative and printing it on fiber paper.',
      },
    ],
  },
  {
    slug: 'neon-city-nights',
    theme: 'Neon Nights After Dark',
    explanation:
      'Rain, neon signs, and long exposures transform city streets into glowing nighttime scenes.',
    hint: 'Focus on bright signs, wet streets, and photography after sunset.',
    connected: [
      {
        title: 'Rain-soaked neon alley long exposure',
        author: 'NightWalker',
        subreddit: 'nightphotography',
        score: 6100,
        content:
          'A slow exposure turned wet pavement into a mirror for the red and blue signs above.',
        description: 'Photographers chasing light, motion, and color after dark.',
      },
      {
        title: 'Restoring a vintage motel neon sign',
        author: 'GlowRepair',
        subreddit: 'neon',
        score: 2800,
        content:
          'Rebuilt the transformer and replaced broken tubes to bring the old sign back to life.',
        description: 'Neon benders and sign restorers working with glowing glass tubes.',
      },
      {
        title: 'Tokyo street signs glowing after midnight',
        author: 'NeonDrifter',
        subreddit: 'JapanPics',
        score: 4700,
        content:
          'A quiet crossing packed with layered signs, vending machines, and reflections.',
        description: 'Photos and stories from Japanese streets, alleys, and nightlife.',
      },
    ],
    distractors: [
      {
        title: 'Sunrise over a mountain ridge',
        author: 'TrailDawn',
        subreddit: 'EarthPorn',
        score: 7200,
        content: 'Golden light spilling over the ridge before the crowds arrived.',
      },
      {
        title: 'Street photography in bright noon light',
        author: 'MiddayShooter',
        subreddit: 'StreetPhotography',
        score: 2100,
        content: 'Hard shadows and candid moments in a busy downtown square.',
      },
    ],
  },
  {
    slug: 'backyard-bird-engineering',
    theme: 'Backyard Bird Engineering',
    explanation:
      'Feeders, nesting boxes, and window cameras are designed to attract and observe backyard birds.',
    hint: 'Look for bird feeders, nest boxes, and backyard birdwatching setups.',
    connected: [
      {
        title: 'Squirrel-proof bird feeder design that finally works',
        author: 'FeederTinker',
        subreddit: 'birdwatching',
        score: 3300,
        content:
          'A weighted perch and baffle keep squirrels out while chickadees feed freely.',
        description: 'Birders identifying, feeding, and observing wild birds up close.',
      },
      {
        title: 'Building a wren nesting box from scrap cedar',
        author: 'CedarNest',
        subreddit: 'birdhouses',
        score: 1900,
        content:
          'Cut the entrance hole to spec and added a predator guard under the roof.',
        description: 'Makers designing safe nesting boxes for different bird species.',
      },
      {
        title: 'Window bird feeder cam catches a parade of chickadees',
        author: 'WindowBirder',
        subreddit: 'birds',
        score: 4400,
        content:
          'A suction-cup feeder and small camera turned the kitchen window into a bird hide.',
        description: 'A community for sharing bird sightings and backyard bird behavior.',
      },
    ],
    distractors: [
      {
        title: 'Designing a rainwater barrel for the garden',
        author: 'RainCatcher',
        subreddit: 'Gardening',
        score: 1400,
        content: 'A first-flush diverter and mesh lid keep the barrel clean.',
      },
      {
        title: 'Hand-built bat house mounted on a pole',
        author: 'NightFlyers',
        subreddit: 'Wildlife',
        score: 1200,
        content: 'A four-chamber bat house with a warm black roof.',
      },
    ],
  },
  {
    slug: 'analog-sound-rituals',
    theme: 'Analog Sound Rituals',
    explanation:
      'Cassette decks, vinyl lathes, and reel-to-reel machines turn playback into a hands-on ritual.',
    hint: 'Think about tape, vinyl, and mechanical sound formats.',
    connected: [
      {
        title: 'Cleaning and demagnetizing a cassette deck',
        author: 'TapeKeeper',
        subreddit: 'cassettes',
        score: 2400,
        content:
          'Fresh pads and a careful demagnetize made old mixtapes sound surprisingly clear.',
        description: 'Cassette collectors trading tapes and maintaining decks.',
      },
      {
        title: 'First lathe cut record from a bedroom studio',
        author: 'LatheNoob',
        subreddit: 'vinyl',
        score: 3900,
        content:
          'Cut a one-sided acetate record and learned quickly how unforgiving the lathe is.',
        description: 'Vinyl collectors, pressing nerds, and lathe-cut experimenters.',
      },
      {
        title: 'Reel-to-reel tape alignment by ear',
        author: 'Rewound',
        subreddit: 'ReelToReel',
        score: 2100,
        content: 'Adjusted azimuth until the high hats snapped back into focus.',
        description: 'Open-reel recordists aligning machines and preserving analog tape.',
      },
    ],
    distractors: [
      {
        title: 'Building a portable Bluetooth speaker',
        author: 'SpeakerBox',
        subreddit: 'electronics',
        score: 1700,
        content: 'A compact 3D-printed enclosure with a surprising amount of bass.',
      },
      {
        title: 'MIDI controller layout for live sets',
        author: 'LiveRig',
        subreddit: 'synthesizers',
        score: 2600,
        content: 'Mapping faders and pads for a fast live performance workflow.',
      },
    ],
  },
  {
    slug: 'volcanic-geology',
    theme: 'Volcanic Landscapes',
    explanation:
      'Lava flows, basalt columns, obsidian, and pumice reveal how volcanoes reshape the ground.',
    hint: 'Look for cooled lava, volcanic rock, and landscapes built by eruptions.',
    connected: [
      {
        title: 'Basalt columns formed by ancient lava flows',
        author: 'RockReader',
        subreddit: 'geology',
        score: 5600,
        content:
          'The hexagonal joints are a cooling pattern preserved in the old lava flow.',
        description: 'Geologists and enthusiasts decoding landscapes and rock formations.',
      },
      {
        title: 'Hiking across a still-warm lava field',
        author: 'VolcanoTrail',
        subreddit: 'volcanology',
        score: 3400,
        content: 'Steam vents and fresh black rock made the route feel active underfoot.',
        description: 'People following eruptions, volcanoes, and volcanic hazards.',
      },
      {
        title: 'Obsidian and pumice found near an old eruption',
        author: 'PumicePocket',
        subreddit: 'rocks',
        score: 1800,
        content:
          'Light pumice and glassy obsidian collected from the same eruption layer.',
        description: 'Rock collectors identifying minerals, fossils, and geological finds.',
      },
    ],
    distractors: [
      {
        title: 'Glacier retreat measured over ten years',
        author: 'IceWatch',
        subreddit: 'climate',
        score: 2200,
        content: 'Repeat photographs show the terminus moving far up the valley.',
      },
      {
        title: 'Sandstone arches after a flash flood',
        author: 'DesertWalker',
        subreddit: 'hiking',
        score: 2900,
        content: 'Fresh scour marks and standing water under the natural arches.',
      },
    ],
  },
  {
    slug: 'compact-living',
    theme: 'Tiny Spaces, Clever Living',
    explanation:
      'Small homes, vans, and compact storage turn limited square footage into practical living space.',
    hint: 'Focus on small homes, vans, and storage that makes every inch count.',
    connected: [
      {
        title: 'Converted cargo van with a fold-out kitchen',
        author: 'VanBuilder',
        subreddit: 'vanlife',
        score: 5100,
        content: 'A fold-out galley, removable bed, and roof vent made the van livable.',
        description: 'People building and living in converted vans and campers.',
      },
      {
        title: 'A 190-square-foot tiny house with a loft bed',
        author: 'SmallFootprint',
        subreddit: 'TinyHouses',
        score: 3800,
        content: 'A ladder, loft bed, and compact stairs keep the main room open.',
        description: 'Designers and owners of small, efficient tiny homes.',
      },
      {
        title: 'Minimalist apartment proves less furniture works',
        author: 'LessStuff',
        subreddit: 'minimalism',
        score: 2600,
        content: 'One multi-use table and hidden storage replaced half the old furniture.',
        description: 'People simplifying possessions and designing calmer small spaces.',
      },
    ],
    distractors: [
      {
        title: 'Full-size workshop organization system',
        author: 'ShopTidy',
        subreddit: 'Woodworking',
        score: 3100,
        content: 'French cleat walls and rolling cabinets for a large garage shop.',
      },
      {
        title: 'Open-plan loft renovation with a double-height ceiling',
        author: 'BigRoomStudio',
        subreddit: 'InteriorDesign',
        score: 2400,
        content:
          'Removed interior walls to open up 1,200 square feet of living space beneath the original timber beams.',
      },
    ],
  },
];

const createSeedPost = (item: ThemeSeedPost, id: string): PuzzlePost => ({
  id,
  title: item.title,
  author: item.author.trim(),
  subreddit: item.subreddit,
  score: item.score,
  content: item.content,
  permalink: `/r/${item.subreddit}`,
});

const createPuzzleFromSeed = (seed: ThemeSeed): Puzzle => {
  const connectedPosts = seed.connected.map((item, index) =>
    createSeedPost(item, `p${index + 1}`)
  );
  const distractorPosts = seed.distractors.map((item, index) =>
    createSeedPost(item, `p${index + 4}`)
  );
  const posts = [...connectedPosts, ...distractorPosts];

  return {
    id: seed.slug,
    date: seed.slug,
    posts,
    connection: {
      theme: seed.theme,
      explanation: seed.explanation,
      hint: seed.hint,
      connectedPostIds: connectedPosts.map((post) => post.id),
      distractorPostIds: distractorPosts.map((post) => post.id),
    },
    subredditQuestions: connectedPosts.map((post, index) => ({
      postId: post.id,
      correctSubreddit: `r/${post.subreddit}`,
      options: buildSubredditOptions(
        `r/${post.subreddit}`,
        posts.map((candidate) => candidate.subreddit)
      ),
      description: seed.connected[index]?.description,
    })),
  };
};

const PUZZLE_BANK: Puzzle[] = [
  ...DEFAULT_PUZZLES,
  ...EXTRA_THEME_SEEDS.map((seed) => createPuzzleFromSeed(seed)),
];

const POST_SEARCH_QUERIES: Record<string, Record<string, string>> = {
  '2026-11-24': {
    p1: 'sourdough starter',
    p2: 'lacto fermentation',
    p3: 'homebrew fermentation yeast',
    p4: '3d print benchy',
    p5: 'bench power supply thermal cutoff',
  },
  '2026-11-25': {
    p1: 'waterstone sharpening',
    p2: 'chisel mirror polish',
    p3: 'gyuto knife sharpening',
    p4: 'rotring 600 pen',
    p5: 'watchmaking hairspring',
  },
  '2026-11-26': {
    p1: 'abandoned theater',
    p2: 'factory nature reclaiming',
    p3: 'moss sidewalk',
    p4: 'bike lane markings repaving',
    p5: 'library wallpaper restoration',
  },
  '2026-11-27': {
    p1: 'hand forged knife leaf spring',
    p2: 'damascus billet forge welded',
    p3: 'hand forged axe head',
    p4: 'fountain pen nib smoothing',
    p5: 'speedcubing finger tricks',
  },
  '2026-11-28': {
    p1: 'snowflake microscope',
    p2: 'butterfly wing scales microscope',
    p3: 'pollen grains electron microscope',
    p4: 'aurora frozen lake',
    p5: 'large format film scan city street',
  },
  '2026-11-29': {
    p1: 'astrophotography milky way',
    p2: 'light painting photography',
    p3: 'star trails landscape astro',
    p4: 'sunrise mountain ridge',
    p5: 'product photo lighting studio',
  },
  '2026-11-30': {
    p1: 'cast iron waffle iron restoration',
    p2: 'vintage tube amp restoration',
    p3: 'book binding restoration',
    p4: 'espresso machine calibration',
    p5: 'custom gaming pc build',
  },
};

const EXTRA_POST_SEARCH_QUERIES: Record<string, Record<string, string>> = {
  'Miniature Model Worlds': {
    p1: 'miniature rainy street diorama',
    p2: 'dollhouse miniature room lighting',
    p3: 'n scale model railway depot',
    p4: '35mm film roll home developing',
    p5: 'macro water droplets spider web',
  },
  'Bringing Vintage Cameras Back': {
    p1: 'restored rangefinder light seals',
    p2: 'cleaning fungus vintage lens',
    p3: 'folding camera restoration film',
    p4: 'custom mechanical keyboard build',
    p5: 'darkroom digital negative print',
  },
  'Neon Nights After Dark': {
    p1: 'rain soaked neon alley long exposure',
    p2: 'vintage motel neon sign restoration',
    p3: 'tokyo neon street signs night',
    p4: 'sunrise mountain ridge',
    p5: 'noon street photography',
  },
  'Backyard Bird Engineering': {
    p1: 'squirrel proof bird feeder',
    p2: 'wren nesting box cedar',
    p3: 'window bird feeder camera',
    p4: 'rainwater barrel garden',
    p5: 'bat house pole',
  },
  'Analog Sound Rituals': {
    p1: 'cassette deck cleaning demagnetizing',
    p2: 'lathe cut vinyl record',
    p3: 'reel to reel azimuth alignment',
    p4: 'portable bluetooth speaker build',
    p5: 'midi controller live set',
  },
  'Volcanic Landscapes': {
    p1: 'basalt columns lava flow',
    p2: 'hiking lava field steam vents',
    p3: 'obsidian pumice eruption',
    p4: 'glacier retreat timelapse',
    p5: 'sandstone arches flash flood',
  },
  'Tiny Spaces, Clever Living': {
    p1: 'converted cargo van fold out kitchen',
    p2: '190 square foot tiny house loft',
    p3: 'minimalist apartment hidden storage',
    p4: 'workshop french cleat organization',
    p5: 'open plan loft renovation',
  },
};

const THEME_SIGNAL_TERMS: Record<string, string[]> = {
  'Fermentation & Temperature Control': ['ferment', 'sourdough', 'starter', 'yeast', 'kveik', 'lacto', 'cold retard'],
  'The Art of the Razor Edge': ['sharpen', 'edge', 'bevel', 'burr', 'whetstone', 'waterstone', 'hones', 'hair'],
  'Urban Decay & Nature Reclaiming': ['abandoned', 'overgrown', 'vines', 'moss', 'decay', 'ruin', 'factory', 'theater', 'sidewalk'],
  'Hammer, Anvil & Quench': ['forge', 'forged', 'anvil', 'quench', 'damascus', 'blade', 'hammer', 'steel', 'axe', 'temper'],
  'Natural Patterns Under the Microscope': ['microscope', 'magnification', '500x', '40x', 'micro', 'crystal', 'wing scales', 'snowflake', 'pollen', 'electron'],
  'Long Exposures After Dark': ['long exposure', 'night', 'milky way', 'light painting', 'star trail', 'astro', 'exposure'],
  'Bringing Antiques Back to Life': ['restor', 'vintage', 'antique', 'century', 'rebinding', 'tube amp', 'cast iron', 'watch'],
  'Miniature Model Worlds': ['miniature', 'diorama', 'scale', 'dollhouse', 'model railway', 'model train', 'n-scale', 'tiny'],
  'Bringing Vintage Cameras Back': ['camera', 'rangefinder', 'lens', 'film', 'shutter', 'folding camera', 'light seals'],
  'Neon Nights After Dark': ['neon', 'night', 'long exposure', 'wet pavement', 'street signs', 'glowing', 'midnight'],
  'Backyard Bird Engineering': ['bird', 'feeder', 'nesting', 'wren', 'chickadee', 'nest box', 'window'],
  'Analog Sound Rituals': ['cassette', 'vinyl', 'lathe', 'reel', 'tape', 'azimuth', 'analog'],
  'Volcanic Landscapes': ['lava', 'basalt', 'volcan', 'obsidian', 'pumice', 'eruption'],
  'Tiny Spaces, Clever Living': ['tiny', 'vanlife', 'van', 'loft', 'minimalist', 'small', 'compact', 'storage'],
};

type RealPostMatch = {
  post: Post;
  thumbnailUrl: string;
};

function stripSubredditPrefix(value: string): string {
  return value.startsWith('r/') ? value.slice(2) : value;
}

function isRedditHostedUrl(value: string): boolean {
  try {
    const { hostname } = new URL(value);
    const host = hostname.toLowerCase();
    return (
      host === 'reddit.com' ||
      host.endsWith('.reddit.com') ||
      host === 'redd.it' ||
      host.endsWith('.redd.it') ||
      host === 'redditmedia.com' ||
      host.endsWith('.redditmedia.com')
    );
  } catch {
    return false;
  }
}

function isSafePost(post: Post): boolean {
  return (
    !post.nsfw &&
    !post.removed &&
    !post.spoiler &&
    !post.spam &&
    !post.quarantined &&
    post.title.trim().length > 0 &&
    post.permalink.length > 0
  );
}

async function findThumbnailUrl(post: Post): Promise<string | undefined> {
  const thumbnailUrl = post.thumbnail?.url;
  const galleryUrl = post.gallery[0]?.url;
  const directUrl =
    thumbnailUrl && isRedditHostedUrl(thumbnailUrl)
      ? thumbnailUrl
      : galleryUrl && isRedditHostedUrl(galleryUrl)
        ? galleryUrl
        : undefined;

  if (!directUrl) return undefined;

  try {
    const enriched = await post.getEnrichedThumbnail();
    const enrichedUrl = enriched?.image?.url;
    if (enrichedUrl && isRedditHostedUrl(enrichedUrl)) {
      return enrichedUrl;
    }
  } catch (error) {
    console.warn('Could not load enriched Reddit thumbnail:', error);
  }

  return directUrl;
}

function countThemeSignals(post: Post, signalTerms: string[]): number {
  if (signalTerms.length === 0) return 0;

  const haystack = `${post.title} ${post.body ?? ''}`.toLowerCase();
  return signalTerms.filter((term) => haystack.includes(term.toLowerCase())).length;
}

type RealPostSearch = {
  query: string;
  subredditName?: string;
  minimumMatches: number;
};

async function findRealPostMatch(
  query: string,
  subredditName: string,
  signalTerms: string[]
): Promise<RealPostMatch | null> {
  const searches: RealPostSearch[] = [
    { query, subredditName, minimumMatches: signalTerms.length > 0 ? 1 : 0 },
    { query, minimumMatches: signalTerms.length > 0 ? 2 : 0 },
  ];

  for (const search of searches) {
    try {
      const posts = await reddit
        .searchPosts({
          query: search.query,
          ...(search.subredditName ? { subredditName: search.subredditName } : {}),
          sort: 'top',
          timeframe: 'all',
          limit: 8,
          pageSize: 8,
        })
        .get(8);

      for (const post of posts) {
        if (!isSafePost(post)) continue;
        if (countThemeSignals(post, signalTerms) < search.minimumMatches) continue;
        const thumbnailUrl = await findThumbnailUrl(post);
        if (thumbnailUrl) return { post, thumbnailUrl };
      }
    } catch (error) {
      console.warn(`Reddit post search failed for "${query}":`, error);
    }
  }

  return null;
}

function toPuzzlePost(id: string, match: RealPostMatch): PuzzlePost {
  const body = match.post.body?.trim() ?? '';
  const content = body.length > 900 ? `${body.slice(0, 897)}...` : body;

  return {
    id,
    title: match.post.title,
    author: match.post.authorName,
    subreddit: match.post.subredditName,
    score: match.post.score,
    thumbnailUrl: match.thumbnailUrl,
    permalink: match.post.permalink,
    content,
  };
}

function buildSubredditOptions(correctSubreddit: string, candidates: string[]): string[] {
  const options = [correctSubreddit];
  const fallbacks = ['r/pics', 'r/photography', 'r/DIY', 'r/science', 'r/AskReddit'];

  for (const candidate of [...candidates, ...fallbacks]) {
    const formatted = formatSubreddit(stripSubredditPrefix(candidate));
    if (!options.includes(formatted)) options.push(formatted);
    if (options.length === 3) break;
  }

  return options;
}

async function enrichPuzzleWithRealPosts(puzzle: Puzzle): Promise<Puzzle> {
  const queries = POST_SEARCH_QUERIES[puzzle.id] ?? {};
  const extraQueries = EXTRA_POST_SEARCH_QUERIES[puzzle.connection.theme] ?? {};
  const signalTerms = THEME_SIGNAL_TERMS[puzzle.connection.theme] ?? [];
  const distractorPostIds = new Set(puzzle.connection.distractorPostIds);
  const posts: PuzzlePost[] = [];

  for (const seedPost of puzzle.posts) {
    const query = queries[seedPost.id] ?? extraQueries[seedPost.id] ?? seedPost.title;
    const match = await findRealPostMatch(
      query,
      stripSubredditPrefix(seedPost.subreddit),
      distractorPostIds.has(seedPost.id) ? [] : signalTerms
    );
    posts.push(
      match
        ? toPuzzlePost(seedPost.id, match)
        : { ...seedPost, thumbnailUrl: undefined }
    );
  }

  const subredditQuestions = puzzle.subredditQuestions.map((question) => {
    const post = posts.find((candidate) => candidate.id === question.postId);
    const correctSubreddit = post ? formatSubreddit(post.subreddit) : question.correctSubreddit;
    const otherSubreddits = posts
      .filter((candidate) => candidate.id !== question.postId)
      .map((candidate) => candidate.subreddit);

    return {
      ...question,
      correctSubreddit,
      options: buildSubredditOptions(correctSubreddit, [
        ...otherSubreddits,
        ...question.options,
      ]),
    };
  });

  return { ...puzzle, posts, subredditQuestions };
}

export type UserProgress = {
  streak: number;
  totalCompleted: number;
  lifetimeStars: number;
  flairTier: FlairTier;
};

const PUZZLE_VERSION = '9';
const THUMBNAIL_RETRY_MS = 10 * 60 * 1000;

export async function seedPuzzles(): Promise<void> {
  let thumbnailCount = 0;

  for (const puzzle of DEFAULT_PUZZLES) {
    const enrichedPuzzle = await enrichPuzzleWithRealPosts(puzzle);
    const shuffledPuzzle: Puzzle = {
      ...enrichedPuzzle,
      posts: shuffleWithSeed(enrichedPuzzle.posts, puzzle.id),
    };
    thumbnailCount += shuffledPuzzle.posts.filter((post) => post.thumbnailUrl).length;
    await redis.set(`${KEYS.PUZZLE}${puzzle.id}`, JSON.stringify(shuffledPuzzle));
  }

  await redis.set(KEYS.PUZZLE_VERSION, PUZZLE_VERSION);
  await redis.set(KEYS.PUZZLE_THUMBNAILS, thumbnailCount >= 25 ? '1' : '0');
  await redis.set(KEYS.LAST_SEED_ATTEMPT, Date.now().toString());
}

export async function ensurePuzzlesSeeded(): Promise<void> {
  const currentVersion = await redis.get(KEYS.PUZZLE_VERSION);
  const hasThumbnails = await redis.get(KEYS.PUZZLE_THUMBNAILS);
  const lastAttemptValue = await redis.get(KEYS.LAST_SEED_ATTEMPT);
  const lastAttempt = lastAttemptValue ? Number(lastAttemptValue) : 0;
  const retryDue =
    !Number.isFinite(lastAttempt) || Date.now() - lastAttempt >= THUMBNAIL_RETRY_MS;
  const versionChanged = currentVersion !== PUZZLE_VERSION;

  if (versionChanged || (hasThumbnails !== '1' && retryDue)) {
    await seedPuzzles();
  }

  if (versionChanged) {
    // Extra theme puzzles are enriched lazily, so drop their cached copies to
    // pick up rewritten content after a puzzle-version bump.
    await Promise.all(
      EXTRA_THEME_SEEDS.map((seed) => redis.del(`${KEYS.PUZZLE}${seed.slug}`))
    );
  }
}

function parsePuzzle(data: string): Puzzle {
  const parsed: Puzzle = JSON.parse(data);
  return parsed;
}

function parseSession(data: string, puzzleId: string): GameSession {
  const stored: Partial<GameSession> = JSON.parse(data);
  return normalizeSession(stored, puzzleId);
}

function normalizeStage(value: unknown): GameState {
  if (value === 'STAGE_1' || value === 'STAGE_1_READY' || value === 'STAGE_1_FIRST_SUBMISSION') {
    return 'STAGE_1_READY';
  }
  if (value === 'STAGE_1_SECOND_CHANCE') return 'STAGE_1_SECOND_CHANCE';
  if (value === 'STAGE_1_SUCCESS') return 'STAGE_1_SUCCESS';
  if (value === 'STAGE_1_FAILED') return 'STAGE_1_READY';
  if (value === 'STAGE_2' || value === 'STAGE_2_READY') return 'STAGE_2_READY';
  if (value === 'STAGE_2_QUESTION_2') return 'STAGE_2_QUESTION_2';
  if (value === 'STAGE_2_QUESTION_3') return 'STAGE_2_QUESTION_3';
  if (value === 'RESULTS') return 'RESULTS';
  if (value === 'COMPLETED') return 'COMPLETED';
  return 'STAGE_1_READY';
}

function normalizeSession(stored: Partial<GameSession>, puzzleId: string): GameSession {
  const normalizedStage = normalizeStage(stored.stage);
  const stage1Correct =
    stored.stage1Correct === true ||
    normalizedStage === 'STAGE_1_SUCCESS' ||
    normalizedStage === 'STAGE_2_READY' ||
    normalizedStage === 'STAGE_2_QUESTION_2' ||
    normalizedStage === 'STAGE_2_QUESTION_3' ||
    normalizedStage === 'RESULTS' ||
    normalizedStage === 'COMPLETED';

  const selectedPostIds: string[] = [];
  if (Array.isArray(stored.selectedPostIds)) {
    for (const id of stored.selectedPostIds) {
      if (typeof id === 'string') selectedPostIds.push(id);
    }
  }

  const stage2Answers: Stage2Answer[] = [];
  if (Array.isArray(stored.stage2Answers)) {
    for (const item of stored.stage2Answers) {
      const answer: Partial<Stage2Answer> = item;
      if (
        typeof answer.postId === 'string' &&
        typeof answer.selectedSubreddit === 'string' &&
        typeof answer.isCorrect === 'boolean' &&
        typeof answer.lockedAt === 'number'
      ) {
        stage2Answers.push({
          postId: answer.postId,
          selectedSubreddit: answer.selectedSubreddit,
          isCorrect: answer.isCorrect,
          lockedAt: answer.lockedAt,
        });
      }
    }
  }

  const stage1Attempts = typeof stored.stage1Attempts === 'number' ? stored.stage1Attempts : 0;
  const startedAt = typeof stored.startedAt === 'number' ? stored.startedAt : Date.now();
  const storedCompletedAt = typeof stored.completedAt === 'number' ? stored.completedAt : undefined;
  const stage: GameState = storedCompletedAt ? 'COMPLETED' : normalizedStage;

  return {
    puzzleId: typeof stored.puzzleId === 'string' ? stored.puzzleId : puzzleId,
    stage,
    selectedPostIds,
    stage1Attempts,
    stage1Correct,
    stage2Answers,
    stage2CurrentQuestion:
      typeof stored.stage2CurrentQuestion === 'number'
        ? stored.stage2CurrentQuestion
        : stage2Answers.length,
    startedAt,
    timerStarted: stored.timerStarted === true,
    completedAt: storedCompletedAt,
    score: stored.score,
    streak: stored.streak,
  };
}

function sessionKey(userId: string, puzzleId: string): string {
  return `${KEYS.SESSION}${userId}:${puzzleId}`;
}

async function readSession(userId: string, puzzleId: string): Promise<GameSession> {
  const data = await redis.get(sessionKey(userId, puzzleId));
  if (!data) throw new Error('Session not found');
  const session = parseSession(data, puzzleId);
  return session;
}

async function saveSession(userId: string, session: GameSession): Promise<void> {
  await redis.set(sessionKey(userId, session.puzzleId), JSON.stringify(session));
}

export function toPublicSession(session: GameSession): PublicGameSession {
  return {
    puzzleId: session.puzzleId,
    stage: session.stage,
    selectedPostIds: [...session.selectedPostIds],
    stage1Attempts: session.stage1Attempts,
    stage1Correct: session.stage1Correct,
    stage2Answers: session.stage2Answers.map((answer) => ({
      postId: answer.postId,
      selectedSubreddit: answer.selectedSubreddit,
      lockedAt: answer.lockedAt,
    })),
    stage2CurrentQuestion: session.stage2CurrentQuestion,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    score: session.score,
    streak: session.streak,
  };
}

function getPuzzleTemplate(puzzleId: string): Puzzle | undefined {
  const exactMatch = PUZZLE_BANK.find((puzzle) => puzzle.id === puzzleId);
  if (exactMatch) return exactMatch;
  return PUZZLE_BANK[getDailyPuzzleIndex(puzzleId, PUZZLE_BANK.length)];
}

export async function getPuzzle(puzzleId?: string): Promise<Puzzle | null> {
  await ensurePuzzlesSeeded();

  const requestedId = puzzleId ?? getTodayPuzzleId();
  const data = await redis.get(`${KEYS.PUZZLE}${requestedId}`);
  if (data) return parsePuzzle(data);

  const template = getPuzzleTemplate(requestedId);
  if (!template) return null;

  const resolvedPuzzle: Puzzle = {
    ...template,
    id: requestedId,
    date: template.date,
  };

  try {
    const enrichedPuzzle = await enrichPuzzleWithRealPosts(resolvedPuzzle);
    const shuffledPuzzle: Puzzle = {
      ...enrichedPuzzle,
      posts: shuffleWithSeed(enrichedPuzzle.posts, requestedId),
    };
    await redis.set(`${KEYS.PUZZLE}${requestedId}`, JSON.stringify(shuffledPuzzle));
    return shuffledPuzzle;
  } catch (error) {
    console.warn(`Could not enrich puzzle ${requestedId}:`, error);
    return {
      ...resolvedPuzzle,
      posts: shuffleWithSeed(resolvedPuzzle.posts, requestedId),
    };
  }
}

function getDateKeyFromTimestamp(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

async function getSeenPuzzleIds(userId: string): Promise<string[]> {
  const data = await redis.get(`${KEYS.USER_SEEN_PUZZLES}${userId}`);
  if (!data) return [];

  try {
    const parsed: unknown = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

function pickRandomPuzzleId(puzzleIds: readonly string[]): string | null {
  if (puzzleIds.length === 0) return null;
  const index = Math.floor(Math.random() * puzzleIds.length);
  return puzzleIds[index] ?? null;
}

async function assignNextUserPuzzle(
  userId: string,
  previousPuzzleId?: string
): Promise<string | null> {
  const bankIds = PUZZLE_BANK.map((puzzle) => puzzle.id);
  const seen = new Set(await getSeenPuzzleIds(userId));
  let candidates = bankIds.filter(
    (puzzleId) => !seen.has(puzzleId) && puzzleId !== previousPuzzleId
  );

  if (candidates.length === 0) {
    seen.clear();
    await redis.del(`${KEYS.USER_SEEN_PUZZLES}${userId}`);
    candidates = bankIds.filter((puzzleId) => puzzleId !== previousPuzzleId);
    if (candidates.length === 0) candidates = bankIds;
  }

  const nextPuzzleId = pickRandomPuzzleId(candidates);
  if (!nextPuzzleId) return null;

  seen.add(nextPuzzleId);
  await redis.set(`${KEYS.USER_PUZZLE}${userId}`, nextPuzzleId);
  await redis.set(
    `${KEYS.USER_SEEN_PUZZLES}${userId}`,
    JSON.stringify([...seen])
  );
  await redis.del(sessionKey(userId, nextPuzzleId));
  return nextPuzzleId;
}

export async function getAssignedPuzzle(userId: string): Promise<Puzzle | null> {
  await ensurePuzzlesSeeded();

  const activeKey = `${KEYS.USER_PUZZLE}${userId}`;
  const knownPuzzleIds = new Set(PUZZLE_BANK.map((puzzle) => puzzle.id));
  let puzzleId = await redis.get(activeKey);
  let previousPuzzleId = puzzleId;

  if (puzzleId && !knownPuzzleIds.has(puzzleId)) {
    previousPuzzleId = undefined;
    puzzleId = undefined;
  }

  if (puzzleId) {
    const sessionData = await redis.get(sessionKey(userId, puzzleId));
    if (sessionData) {
      const session = parseSession(sessionData, puzzleId);
      if (session.completedAt) {
        if (getDateKeyFromTimestamp(session.completedAt) < getTodayPuzzleId()) {
          previousPuzzleId = puzzleId;
          puzzleId = undefined;
        }
      } else if (
        getDateKeyFromTimestamp(session.startedAt) < getTodayPuzzleId()
      ) {
        // The puzzle carried over from an earlier day: give the player a fresh
        // clock for the new day instead of penalizing the gap.
        session.startedAt = Date.now();
        session.timerStarted = false;
        await saveSession(userId, session);
      }
    }
  }

  if (!puzzleId) {
    puzzleId = await assignNextUserPuzzle(userId, previousPuzzleId) ?? undefined;
  }

  return puzzleId ? getPuzzle(puzzleId) : null;
}

export async function getSession(
  userId: string,
  puzzleId: string
): Promise<{ session: GameSession | null; isNew: boolean }> {
  const data = await redis.get(sessionKey(userId, puzzleId));
  if (data) {
    const session = parseSession(data, puzzleId);
    await saveSession(userId, session);
    return { session, isNew: false };
  }

  const session: GameSession = {
    puzzleId,
    stage: 'STAGE_1_READY',
    selectedPostIds: [],
    stage1Attempts: 0,
    stage1Correct: false,
    stage2Answers: [],
    stage2CurrentQuestion: 0,
    startedAt: Date.now(),
    timerStarted: false,
  };
  await saveSession(userId, session);
  return { session, isNew: true };
}

export async function resetSession(userId: string, puzzleId: string): Promise<GameSession> {
  const session: GameSession = {
    puzzleId,
    stage: 'STAGE_1_READY',
    selectedPostIds: [],
    stage1Attempts: 0,
    stage1Correct: false,
    stage2Answers: [],
    stage2CurrentQuestion: 0,
    startedAt: Date.now(),
    timerStarted: false,
  };
  await saveSession(userId, session);
  return session;
}

export async function startGameTimer(userId: string, puzzleId: string): Promise<GameSession> {
  const session = await readSession(userId, puzzleId);
  if (
    !session.timerStarted &&
    !session.completedAt &&
    session.stage === 'STAGE_1_READY' &&
    session.stage1Attempts === 0 &&
    session.stage1Correct === false &&
    session.stage2Answers.length === 0
  ) {
    session.startedAt = Date.now();
    session.timerStarted = true;
    await saveSession(userId, session);
  }
  return session;
}

function countCorrectSelectedPosts(puzzle: Puzzle, selectedPostIds: string[]): number {
  const correctIds = new Set(puzzle.connection.connectedPostIds);
  let count = 0;
  for (const id of selectedPostIds) {
    if (correctIds.has(id)) count += 1;
  }
  return count;
}

function hasClearedStage2(puzzle: Puzzle, answers: Stage2Answer[]): boolean {
  return (
    answers.length === puzzle.subredditQuestions.length &&
    puzzle.subredditQuestions.every((question) =>
      answers.some((answer) => answer.postId === question.postId && answer.isCorrect)
    )
  );
}

export async function submitStage1(
  userId: string,
  puzzleId: string,
  selectedPostIds: string[]
): Promise<{
  success: boolean;
  correct: boolean;
  attempts: number;
  correctCount: number;
  feedback: {
    correct: boolean;
    correctCount: number;
    attempts: number;
    canRetry: boolean;
    failed: boolean;
  };
  session: GameSession;
}> {
  const puzzle = await getPuzzle(puzzleId);
  if (!puzzle) throw new Error('Puzzle not found');

  const session = await readSession(userId, puzzleId);
  const correctCount = countCorrectSelectedPosts(puzzle, selectedPostIds);

  if (session.stage1Correct) {
    return {
      success: true,
      correct: true,
      attempts: session.stage1Attempts,
      correctCount: 3,
      feedback: {
        correct: true,
        correctCount: 3,
        attempts: session.stage1Attempts,
        canRetry: false,
        failed: false,
      },
      session,
    };
  }

  if (STAGE1_ATTEMPT_CAP !== null && session.stage1Attempts >= STAGE1_ATTEMPT_CAP) {
    return {
      success: false,
      correct: false,
      attempts: session.stage1Attempts,
      correctCount: 0,
      feedback: {
        correct: false,
        correctCount: 0,
        attempts: session.stage1Attempts,
        canRetry: false,
        failed: true,
      },
      session,
    };
  }

  session.selectedPostIds = selectedPostIds;
  session.stage1Attempts += 1;

  if (correctCount === 3) {
    session.stage1Correct = true;
    session.stage = 'STAGE_1_SUCCESS';
    session.stage2CurrentQuestion = 0;
    session.stage2Answers = [];
    await saveSession(userId, session);
    return {
      success: true,
      correct: true,
      attempts: session.stage1Attempts,
      correctCount,
      feedback: {
        correct: true,
        correctCount,
        attempts: session.stage1Attempts,
        canRetry: false,
        failed: false,
      },
      session,
    };
  }

  session.stage = 'STAGE_1_SECOND_CHANCE';
  await saveSession(userId, session);
  return {
    success: false,
    correct: false,
    attempts: session.stage1Attempts,
    correctCount,
    feedback: {
      correct: false,
      correctCount,
      attempts: session.stage1Attempts,
      canRetry: true,
      failed: false,
    },
    session,
  };
}

export async function submitStage2(
  userId: string,
  puzzleId: string,
  postId: string,
  selectedSubreddit: string
): Promise<{
  answer: Stage2Answer;
  questionIndex: number;
  totalAnswers: number;
  complete: boolean;
  session: GameSession;
}> {
  const puzzle = await getPuzzle(puzzleId);
  if (!puzzle) throw new Error('Puzzle not found');

  const session = await readSession(userId, puzzleId);
  if (
    session.completedAt ||
    session.stage === 'COMPLETED' ||
    session.stage === 'RESULTS'
  ) {
    throw new Error('This daily puzzle is already complete');
  }
  if (!session.stage1Correct) throw new Error('Stage 1 is not complete');

  const questionIndex = puzzle.subredditQuestions.findIndex(
    (question) => question.postId === postId
  );
  const question = puzzle.subredditQuestions[questionIndex];
  if (!question) throw new Error('Invalid post for this puzzle');
  if (!question.options.includes(selectedSubreddit)) throw new Error('Invalid option');

  const answer: Stage2Answer = {
    postId,
    selectedSubreddit,
    isCorrect: selectedSubreddit === question.correctSubreddit,
    lockedAt: Date.now(),
  };
  const existingIndex = session.stage2Answers.findIndex((item) => item.postId === postId);
  if (existingIndex >= 0) {
    session.stage2Answers[existingIndex] = answer;
  } else {
    session.stage2Answers.push(answer);
  }

  const questionOrder = new Map(
    puzzle.subredditQuestions.map((item, index) => [item.postId, index])
  );
  session.stage2Answers.sort(
    (a, b) => (questionOrder.get(a.postId) ?? 0) - (questionOrder.get(b.postId) ?? 0)
  );

  session.stage2CurrentQuestion = questionIndex;
  const complete = hasClearedStage2(puzzle, session.stage2Answers);
  session.stage = complete ? 'RESULTS' : 'STAGE_2_READY';

  await saveSession(userId, session);
  return {
    answer,
    questionIndex,
    totalAnswers: session.stage2Answers.length,
    complete,
    session,
  };
}

async function getProgress(
  userId: string
): Promise<{ streak: number; totalCompleted: number; lifetimeStars: number }> {
  const streakData = await redis.get(`${KEYS.STREAK}${userId}`);
  const totalData = await redis.get(`${KEYS.TOTAL_COMPLETED}${userId}`);
  const starsData = await redis.get(`${KEYS.LIFETIME_STARS}${userId}`);
  return {
    streak: streakData ? parseInt(streakData, 10) : 0,
    totalCompleted: totalData ? parseInt(totalData, 10) : 0,
    lifetimeStars: starsData ? parseInt(starsData, 10) : 0,
  };
}

function toUtcDate(value: string): Date | null {
  const parts = value.split('-');
  if (parts.length !== 3) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  return new Date(Date.UTC(year, month - 1, day));
}

function isConsecutiveDate(previous: string, current: string): boolean {
  const previousDate = toUtcDate(previous);
  const currentDate = toUtcDate(current);
  if (!previousDate || !currentDate) return false;
  return currentDate.getTime() - previousDate.getTime() === 86_400_000;
}

async function completeDailyAttempt(
  userId: string,
  starsEarned: number
): Promise<{ streak: number; totalCompleted: number; lifetimeStars: number }> {
  const today = getTodayPuzzleId();
  const playedKey = `${KEYS.PLAYED}${userId}:${today}`;
  const alreadyPlayed = await redis.get(playedKey);
  if (alreadyPlayed) return getProgress(userId);

  await redis.set(playedKey, '1');

  const progress = await getProgress(userId);
  const lastCompletedDate = await redis.get(`${KEYS.LAST_COMPLETED}${userId}`);
  const streak =
    lastCompletedDate && isConsecutiveDate(lastCompletedDate, today)
      ? progress.streak + 1
      : 1;
  const totalCompleted = progress.totalCompleted + 1;
  const lifetimeStars = progress.lifetimeStars + starsEarned;

  await redis.set(`${KEYS.STREAK}${userId}`, streak.toString());
  await redis.set(`${KEYS.LAST_COMPLETED}${userId}`, today);
  await redis.set(`${KEYS.TOTAL_COMPLETED}${userId}`, totalCompleted.toString());
  await redis.set(`${KEYS.LIFETIME_STARS}${userId}`, lifetimeStars.toString());

  return { streak, totalCompleted, lifetimeStars };
}

export async function calculateScore(userId: string, puzzleId: string): Promise<GameScore> {
  const puzzle = await getPuzzle(puzzleId);
  if (!puzzle) throw new Error('Puzzle not found');

  const session = await readSession(userId, puzzleId);

  if (session.score) {
    const progress = await getProgress(userId);
    return {
      ...session.score,
      streak: session.score.streak || progress.streak,
      totalCompleted: session.score.totalCompleted || progress.totalCompleted,
      lifetimeStars: session.score.lifetimeStars || progress.lifetimeStars,
      flairTier: session.score.flairTier || getFlairTier(progress.totalCompleted),
    };
  }

  if (!session.stage1Correct) {
    throw new Error('Stage 1 is still in progress');
  }
  if (!hasClearedStage2(puzzle, session.stage2Answers)) {
    throw new Error('Stage 2 must be cleared correctly');
  }

  const correctGuesses = session.stage1Correct
    ? session.stage2Answers.filter((answer) => answer.isCorrect).length
    : 0;
  const completedAt = Date.now();
  const elapsedMs = Math.max(0, completedAt - session.startedAt);
  const starsEarned = getStarsForElapsedMs(elapsedMs);
  const progress = await completeDailyAttempt(userId, starsEarned);

  const score: GameScore = {
    connectionSolved: session.stage1Correct,
    correctSubredditGuesses: correctGuesses,
    starsEarned,
    elapsedMs,
    streak: progress.streak,
    totalCompleted: progress.totalCompleted,
    lifetimeStars: progress.lifetimeStars,
    flairTier: getFlairTier(progress.totalCompleted),
  };

  session.score = score;
  session.streak = progress.streak;
  session.completedAt = completedAt;
  session.stage = 'COMPLETED';
  await saveSession(userId, session);

  return score;
}

export async function getStreak(userId: string): Promise<UserProgress> {
  const progress = await getProgress(userId);
  return {
    ...progress,
    flairTier: getFlairTier(progress.totalCompleted),
  };
}
