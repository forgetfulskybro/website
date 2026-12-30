export interface GameType {
  target: string;
  igdbId: number;
  title: string;
  image: string | null;
  myRating: number | null;
  website: string;
  progress?: string;
  reviewText?: string;
}

const Games: GameType[] = [
  {
    target: "atomfall",
    igdbId: 305159,
    title: "Atomfall",
    image: "/atomfall.jpg",
    myRating: 7.7,
    website: "https://rebellion.com/games/atomfall/",
    reviewText:
      "This is such an interesting game. From the very beginning when you awake from the Bunker and exit it to gain instant freedom to do whatever you want. The game does not hold your hand on ANYTHING, zero yellow paint (or any color of that matter), and no fast travelling. I was fully expecting maybe it would be a little like Fallout but it truly walks on its own two feet to bring you a unique and intriguing story within 20 or so hours if you're not a completionist. The game was a breath of fresh air as it had me intrigued the entire time. SPOILER: ||I wish we could figure out WHO or WHAT the \"Operator\" was as you could hear what sounded like the voices you hear from the Infection parts of the world. He does say he could be something you thought of in your head but there is notes saying otherwise that others could hear the phone ringing but no voice came through. Also I wish we could learn more about your character and who he was or give us quests to figure out who we were before being sent to the Quarantine Zone but I digress||. I'd recommend getting this game as it has a solid story, gunplay is a joy, the gun animations are very well done, and the notes splattered across the whole Zone are fun to read so you put different points together to figure out what happened to the place.",
  },
  {
    target: "warframe",
    igdbId: 2903,
    title: "Warframe",
    image: "/warframe.png",
    myRating: 7.5,
    website: "https://www.warframe.com/",
    progress: "Around 70% (story wise)",
    reviewText: "The story is very interesting. Sometimes it can be hard to follow since the story isn't in a straight line so you have to put two and two together, but it's definitely an interesting one that I believe anyone could enjoy. The gameplay loop isn't too bad either as there's so many missions types, so many factions, so many frames, weapons, etc. that you can gather that it keeps you engaged. Another thing I will congratulate them for is making the game entirely free. You never have to spend a single dollar to play the game. Now you do have to wait for certain items/warframes to come available as not everything is directly available, but when it does you can get it completely for free. Now if you don't want to grind or want an item right now, you can either pay yourself or you can grind to get good gear and sell it on the market to get enough to buy whatever you want. I just like that it's all possible to get if you put in the effort. Another bonus is they keep updating the game and giving us free updates over time; as of writing this review the Tau update just dropped and man the story telling, the environment, and the world building is really good. I believe Tau is my favorite place so far.",
  },
  {
    target: "hfw",
    igdbId: 112874,
    title: "Horizon: Forbidden West",
    image: "/hfw.png",
    myRating: null,
    website: "https://www.playstation.com/en-us/games/horizon-forbidden-west/pc/",
    progress: "Around 23%",
  },
  {
    target: "tow2",
    igdbId: 152246,
    title: "The Outer Worlds 2",
    image: "/tow2.png",
    myRating: 4.5,
    website: "https://outerworlds2.obsidian.net/",
    progress: "Around 75%",
    reviewText:
      "Where to start. At first the game seemed a little promising with the opening scene which is the tutorial. The more you play, the more you realize the game is just fetch quest after fetch quest. The cast characters are alright but I feel like there was some inclusivity added just for the sake of it. I did enjoy doing the Arbiter missions or killing the cult members but the other companion missions were a bit bland. The game is pretty much exactly like the first game, but runs a bit worse and has visual artifacts here and there. I can't recommend the game, or even finish it as it just becomes so boring after spending 25-30 hours going back and fourth to different planets.",
  },
  {
    target: "dltb",
    igdbId: 314252,
    title: "Dying Light: The Beast",
    image: "/DLTB.png",
    myRating: 8.3,
    website: "https://dyinglightgame.com",
    progress: "Completed",
    reviewText:
      "After playing Dying Light 2 which was okay but I never finished, this was a VERY refreshing installment of the series. Dying Light: The Beast is the second game we needed and I'm glad they listened to their community to bring this exciting experience. The story, the gore, the parkour, the combat, it's all so good and they did a fantastic job. Fully recommend this game to anyone who enjoyed the first game.",
  },
  {
    target: "dl1",
    igdbId: 3042,
    title: "Dying Light",
    image: "/DL1.png",
    myRating: 8,
    website: "https://dyinglightgame.com",
    progress: "Around 10% (2nd Playthrough)",
    reviewText:
      "Dying Light is an exhilarating zombie survival game with a captivating story that keeps you on the edge of your seat. I’ve replayed it multiple times and am diving back in for the 2025 update, and it’s just as thrilling every time. The heart-pounding narrative combined with the adrenaline rush of bashing zombies makes it a standout. I highly recommend Dying Light to anyone who loves action-packed survival horror.",
  },
  {
    target: "tg",
    igdbId: 127697,
    title: "Tainted Grail",
    image: "/tg.png",
    myRating: null,
    website: "https://www.taintedgrail.com/",
    progress: "Around 15%",
  },
  {
    target: "di2",
    igdbId: 7329,
    title: "Dead Island 2",
    image: "/di2.png",
    myRating: null,
    website: "https://deadisland.com/",
    progress: "Around 45%",
  },
  {
    target: "kcdII",
    igdbId: 298526,
    title: "Kingdom Come: Deliverance II",
    image: "/kcdII.png",
    myRating: null,
    website: "https://kingdomcomerpg.com/",
    progress: "Around 15%",
  },
  {
    target: "hogleg",
    igdbId: 136625,
    title: "Hogwarts Legacy",
    image: "/hoglg.jpg",
    myRating: null,
    website: "https://www.hogwartslegacy.com/",
    progress: "14%",
  },
  {
    target: "ijatgc",
    igdbId: 142415,
    title: "Indiana Jones",
    image: "/ij.png",
    myRating: 6.5,
    website: "https://indianajones.bethesda.net/",
    progress: "Completed",
  },
  {
    target: "stalker",
    igdbId: 101440,
    title: "S.T.A.L.K.E.R. 2",
    image: "/stalker.jpg",
    myRating: 6.6,
    website: "https://www.stalker2.com",
    progress: "Around 25%",
  },
  {
    target: "tlou",
    igdbId: 1009,
    title: "The Last of Us",
    image: "/tlou.png",
    myRating: 6,
    website: "https://www.playstation.com/en-us/the-last-of-us/",
    progress: "Completed",
    reviewText:
      "The Last of Us is a timeless classic that needs no introduction. Its story remains compelling even years after its release, standing out in the zombie genre with its unique twist of fungi-infested humans who are hauntingly alive. Unlike typical zombie narratives, this game delivers a fresh and emotionally charged experience. I choose to focus on the first game, as the sequel feels overly drawn out and muddles the story, particularly with the frustrating inability to confront the second main character for her actions after defeating countless enemies. Despite this, The Last of Us remains a must-play for its unforgettable narrative and distinctive take on the genre.",
  },
  {
    target: "dl2",
    igdbId: 102584,
    title: "Dying Light 2",
    image: "/DL2.png",
    myRating: null,
    website: "https://dyinglightgame.com",
    progress: "Around 25% (untracked)",
  },
  {
    target: "got",
    igdbId: 75235,
    title: "Ghost of Tsushima",
    image: "/ghost.jpg",
    myRating: 8.7,
    website: "https://www.suckerpunch.com/category/games/ghostoftsushima/",
    progress: "Around 78% (untracked)",
    reviewText:
      "Ghost of Tsushima is a rare gem, the kind of game that comes along once in a blue moon. It weaves a captivating, beautifully crafted story that draws you in and doesn’t let go. Beyond its stellar narrative, the game’s art style is breathtaking, with visuals that are nothing short of spectacular. I wholeheartedly recommend Ghost of Tsushima to anyone who loves story-driven games. It’s easily one of my all-time favorites, right alongside my beloved Metro series.",
  },
  {
    target: "cy",
    igdbId: 1877,
    title: "Cyberpunk 2077",
    image: "/cyberpunk.ico",
    myRating: 9,
    website: "https://www.cyberpunk.net/us/en/",
    progress: "Around 68% (3rd Playthrough)",
    reviewText:
      "A game which had a lot of issues when it first came out, but has since been patched and improved greatly. After completing all of the endings for the DLC, this game is like a masterpiece. It's a game that has so much replayability with a growing modding community who keeps adding onto it. HIGHLY recommend the game to anyone, not just people who like RPGs.",
  },
  {
    target: "m",
    igdbId: 37016,
    title: "Metro Exodus",
    image: "/metro.png",
    myRating: 9,
    website: "https://www.metrothegame.com/en-us/",
    progress: "Completed Four Times",
    reviewText:
      "The Metro series is my all-time favorite, and Metro Exodus is no exception. From the moment I played the first game, I fell in love with its haunting art style and gripping, immersive story. The dark, grim narrative delivers a chilling experience that’s perfect for fans of horror games. I highly recommend this game to anyone who enjoys story-driven horror with a richly atmospheric world.",
  },
  {
    target: "mll",
    igdbId: 539,
    title: "Metro: Last Light",
    image: "/metroLastLight.png",
    myRating: 8.6,
    website: "https://www.metrothegame.com/en-us/",
    progress: "Completed Four Times",
    reviewText:
      "As the second installment of the Metro series, it marks a pivotal point in its gripping narrative. It seamlessly builds on the foundation of the first game, breathing new life into the story while deepening the dark, atmospheric world. The characters you grow to love in this game become even more compelling by the time you reach the final chapter of the trilogy. Highly recommended.",
  },
  {
    target: "m2033",
    igdbId: 495,
    title: "Metro 2033",
    image: "/metro2033.png",
    myRating: 8.6,
    website: "https://www.metrothegame.com/en-us/",
    progress: "Completed Four Times",
    reviewText:
      "Metro 2033 sets the stage with an unforgettable introduction. As the first game in the trilogy, it launches Artyom’s journey with a hauntingly beautiful story that lays the foundation for the series’ dark and immersive world. The grim, atmospheric narrative captivates from start to finish, and I’m thrilled it continues through two more incredible games. Highly recommended.",
  },
];

export function recentGames() {
  return allGames().slice(0, 3);
}

export function allGames(): GameType[] {
  return Games;
}

// Example layout
// {
//   target: "",
//   igdbId: 0,
//   title: "",
//   image: "/",
//   progress: "",
//   myRating: 0,
//   website: "",
//   reviewText: "",
// }
