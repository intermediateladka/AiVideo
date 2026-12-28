import { CartoonEpisode } from './types';

export interface SeriesPartPlan {
  partNumber: number;
  presetId?: string;
  title: string;
  subtitle: string;
  openingHook: string;
  storyBeat: string;
  cliffhangerHook: string;
  recommendedScenes: number;
}

export const SERIES_NAME = 'Musafir Cafe: Anjaan Diary (10-Part Saga)';

export const MUSAFIR_CAFE_SERIES_ARC: SeriesPartPlan[] = [
  {
    partNumber: 1,
    presetId: 'musafir-cafe-saga-part-1',
    title: 'Musafir Cafe — Part 1: Woh Anjaan Diary',
    subtitle: 'Shaadi Ultimatum, Chai Takkar & The Brass Key',
    openingHook:
      'Baarish ki raat mein Chintu ko Musafir Cafe ke bahar ek aadhi jali brass diary milti hai — jisme likha hai ek khatarnaak raaz!',
    storyBeat:
      'Papa 48 ghante mein shaadi ka ultimatum dete hain, Golu khulasa karta hai ki ladki divorce lawyer Sudha hai, cafe gate par chai takkar ke baad Sudha 15-din ki fake-couple shart rakhti hai — tabhi woh Chintu ki mez par Musafir Cafe ki asli chabi dekh leti hai!',
    cliffhangerHook:
      'Part 2 Hook: Raat 12 baje unknown call aati hai — diary mat kholna! Sudha kaanp kar bolti hai: ismein mere 7 saal pehle gayab bhai ka naam hai!',
    recommendedScenes: 8,
  },
  {
    partNumber: 2,
    presetId: 'musafir-cafe-saga-part-2',
    title: 'Musafir Cafe — Part 2: Chabi Ka Raaz & Secret Shart',
    subtitle: '15-Day Fake Deal & The Hidden Backroom',
    openingHook:
      'Unknown call ke turant baad Chintu aur Sudha lock ki gayi brass diary kholne ke liye aadhi raat ko purane Musafir Cafe pahunchte hain!',
    storyBeat:
      'Dono 15 din ke fake rishte par haath milate hain taaki Papa shaant rahen aur woh chabi ka raaz dhoondh saken. Cafe ke pichhle kamre mein ek purani dhoondhli tasveer milti hai.',
    cliffhangerHook:
      'Part 3 Hook: Photo mein Sudha ke gayab bhai ke kandhe par haath rakh kar khada bachcha koi aur nahi... khud Chintu tha! Par Chintu ko kuch yaad kyun nahi?!',
    recommendedScenes: 8,
  },
  {
    partNumber: 3,
    presetId: 'musafir-cafe-saga-part-3',
    title: 'Musafir Cafe — Part 3: Nakli Roka, Asli Jazbaat',
    subtitle: 'Family Surprise Roka & Golu Ka Gossip Bomb',
    openingHook:
      'Bachpan ki photo dekh kar Chintu aur Sudha dono shock mein hain — tabhi Papa ghar par bina bataye surprise Roka ceremony rakh dete hain!',
    storyBeat:
      'Chintu aur Sudha ko sabke saamne pyaar ka drama karna padta hai, Golu shak mein jaasoosi shuru kar deta hai, aur rasmon ke beech dono sachmuch ek doosre ke kareeb aa jaate hain.',
    cliffhangerHook:
      'Part 4 Hook: Mithai batte hi Sudha ke phone par Mumbai ki sabse badi law firm ka urgent joining notice aata hai — 48 ghante mein Mumbai flight, warna career khatam!',
    recommendedScenes: 8,
  },
  {
    partNumber: 4,
    presetId: 'musafir-cafe-saga-part-4',
    title: 'Musafir Cafe — Part 4: Mumbai Ticket Ya Musafir Cafe?',
    subtitle: 'Midnight Argument & The Torn Train Ticket',
    openingHook:
      'Chintu baarish mein Sudha ka bag rok kar ek aakhri sawaal poochhta hai: kya tumhara har rishta sirf ek case file hai?',
    storyBeat:
      'Sudha apne sapnon aur pyaar ke beech toot jaati hai. Woh apni azaadi chunti hai par raaz ka aadha suraag Chintu ke liye chhod jaati hai.',
    cliffhangerHook:
      'Part 5 Hook: Agli subah Sudha gayab hai — pillow par sirf ek phata Mussoorie ticket aur note hai: "Sach chahiye toh Musafir Cafe pahadon mein aao!"',
    recommendedScenes: 8,
  },
  {
    partNumber: 5,
    presetId: 'musafir-cafe-saga-part-5',
    title: 'Musafir Cafe — Part 5: Pahadon Ki Raat & Toota Dil',
    subtitle: 'Resignation Letter & Midnight Mountain Ride',
    openingHook:
      'Boss ke chehre par resignation rakh kar aur Papa ka gussa jhel kar Chintu thand aur kohre mein akela Mussoorie ke liye nikal padta hai!',
    storyBeat:
      'Raaste mein jeep kharab hoti hai, barf girne lagti hai, aur Chintu har haal mein band pade Musafir Cafe tak pahunchta hai.',
    cliffhangerHook:
      'Part 6 Hook: Jab Chintu jhatke se Musafir Cafe ka darwaza kholta hai — andar pehle se lalten jal rahi hai aur ek anjaan ladki diary ka doosra hissa padh rahi hai!',
    recommendedScenes: 8,
  },
  {
    partNumber: 6,
    presetId: 'musafir-cafe-saga-part-6',
    title: 'Musafir Cafe — Part 6: Preeti Ki Entry & Naya Cafe',
    subtitle: 'Warm Mountain Baker & Revival Of The Cafe',
    openingHook:
      'Andar khadi Preeti (Meena) garam adrak chai badhate hue muskurati hai: "Main Chander ka hi intezaar kar rahi thi!"',
    storyBeat:
      'Preeti batati hai ki uske parivaar ne cafe ko bacha kar rakha tha. Chintu aur Preeti milkar Musafir Cafe ko dubara chamkate hain aur pahadon mein sukoon laut aata hai.',
    cliffhangerHook:
      'Part 7 Hook: Opening night ki bheed ke beech Boss aur Guard bulldozer notice lekar aate hain — aur notice par signature hai... Sudha ki Mumbai law firm ka!',
    recommendedScenes: 8,
  },
  {
    partNumber: 7,
    title: 'Musafir Cafe — Part 7: Bulldozer Notice & Sudha Ki Wapsi',
    subtitle: '24-Hour Demolition Countdown & Betrayal',
    openingHook:
      'Cafe todne mein sirf chhabbees ghante bache hain aur Chintu gusse mein Sudha ke saamne khada hai: "Paison ke liye humara sapna bech diya?!"',
    storyBeat:
      'Poora shehar aur Preeti sadme mein hain. Chintu paper phaad kar Sudha ko cafe se jaane ko kehta hai, tabhi barf tez ho jaati hai.',
    cliffhangerHook:
      'Part 8 Hook: Aansuon mein Sudha mez par ek neela sealed lifafa patakti hai: "Main cafe girane nahi, tumhe 10 saal ki jail se bachane aayi hoon!"',
    recommendedScenes: 8,
  },
  {
    partNumber: 8,
    title: 'Musafir Cafe — Part 8: Purane Dost Rahil Ka Dhokha',
    subtitle: 'The Sealed Envelope & The Real Forgery',
    openingHook:
      'Neela lifafa khulte hi sabke hosh ud jaate hain — 7 saal pehle Musafir Cafe ke papers par Chintu ke naam se farzi loan liya gaya tha!',
    storyBeat:
      'Golu (Rahil) ghabra kar bhaagne ki koshish karta hai aur sach ugal deta hai ki us raat diary kyun jalayi gayi thi aur Sudha ka bhai kahan gaya tha.',
    cliffhangerHook:
      'Part 9 Hook: Golu ungli utha kar kehta hai: "Asli mastermind bahar ka nahi... Chintu ke apne ghar mein baitha hai!" Camera ghoomta hai aur darwaze par koi khada hai!',
    recommendedScenes: 8,
  },
  {
    partNumber: 9,
    title: 'Musafir Cafe — Part 9: Faisle Ki Raat — Preeti Ya Sudha?',
    subtitle: 'The Truth Confessed & Two Hearts Waiting',
    openingHook:
      'Papa kaanpte hue darwaze par aate hain aur sach qubool karte hain ki 7 saal pehle ek galatfaimi aur karz chhupane ke liye unhone cafe band karwaya tha!',
    storyBeat:
      'Saare ilzaam khatam, Musafir Cafe bach jaata hai, aur Sudha ka bhai bhi safe laut aata hai. Barf mein ab ek aakhri sawaal bacha hai — Preeti ka sukoon ya Sudha ka junoon?',
    cliffhangerHook:
      'Part 10 Hook: Chintu blackboard par chalk utha kar ek naam likhta hai aur camera ki taraf mudta hai — "Kiska naam likha hai? Grand Finale Part 10 mein dekho!"',
    recommendedScenes: 8,
  },
  {
    partNumber: 10,
    title: 'Musafir Cafe — Part 10: Zindagi Checklist Nahi Hai! (Grand Finale)',
    subtitle: 'The Final Choice, Papa’s Hug & Musafir Cafe Forever',
    openingHook:
      'Blackboard par likha naam saamne aate hi Sudha aur Preeti dono ki aankhen nam ho jaati hain — par faisla sabka dil jeet leta hai!',
    storyBeat:
      'Chintu apni zindagi ke sukoon aur sachche saath ko chunta hai, Sudha apni azad udaan ke saath Musafir Cafe ki sabse pakki dost banti hai, aur Papa Chintu ko gale laga kar kehte hain: "Tu jeet gaya beta!"',
    cliffhangerHook:
      'Series Finale Complete! Chintu aur Musafir Cafe ki poori 10-part kahani dekhne ke liye shukriya — bonus Kashmir Rally spin-off bhi Studio mein try karein!',
    recommendedScenes: 8,
  },
];

export function matchEpisodeToSeriesPart(
  episode: CartoonEpisode,
  part: SeriesPartPlan
): boolean {
  if (part.presetId && episode.id === part.presetId) return true;
  const titleLower = episode.title.toLowerCase();
  const partTag = `part ${part.partNumber}`;
  return titleLower.includes('musafir cafe') && titleLower.includes(partTag);
}

export function getNextPendingSeriesPart(episodes: CartoonEpisode[]): SeriesPartPlan | null {
  for (const part of MUSAFIR_CAFE_SERIES_ARC) {
    const exists = episodes.some((ep) => matchEpisodeToSeriesPart(ep, part));
    if (!exists) return part;
  }
  return null;
}

export function buildSeriesPartTopic(part: SeriesPartPlan): string {
  return [
    `${part.title} (${SERIES_NAME}).`,
    `Scene 1 MUST start immediately with this viral 3-second hook: ${part.openingHook}`,
    `Main story events: ${part.storyBeat}`,
    `Final scene MUST end with a thrilling cliffhanger hook to pull viewers to the next episode: ${part.cliffhangerHook}`,
  ].join(' ');
}
