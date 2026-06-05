// Curated image library, biased toward Black / Nigerian people and Nigerian
// fashion so the demo reflects its real audience. Same seed → same image
// (deterministic via FNV-1a hash → pool index), so the UI is stable across
// renders and refreshes.
//
// Photos are hot-linked from Pexels via stable CDN URLs. Free, no API key,
// and the IDs were collected manually from Pexels search results. If a photo
// 404s, drop its ID from the array; the next render reshuffles for that seed.

const PORTRAITS: readonly string[] = [
  // Nigerian / Black portraits, mostly head-and-shoulders.
  '37038752', '36786033', '32919057', '37427140', '33511978',
  '5638904',  '31516610', '18315104', '17539169', '34286928',
  '36305665', '32184238', '30541267', '34991785', '33511987',
  '10476512', '35947476', '36134322', '29716428', '29292086',
  '14717207', '35730557', '31951217', '36322502', '34786943',
  '14583112', '34375183', '33128556', '34786947', '19317149',
  '33128558', '33947129', '36726770', '35638373', '30333826',
  '36338866', '16776842', '24972993', '11215214', '12293164',
  '8384894',  '20082052', '36720012', '35986258', '1525358',
  '20198788', '36624783',
];

const FASHION_DESIGNS: readonly string[] = [
  // Full-outfit shots, ankara / agbada / kaftan / lace / contemporary.
  '20370167', '37616473', '37550214', '37514997', '2703042',
  '17192447', '36420121', '33939066', '36455561', '33094130',
  '25907202', '34249446', '32289598', '32853982', '35259733',
  '34323418', '32703124', '12477588', '20423009', '30865963',
  '7702284',  '37550056', '36456207', '34821105', '31485660',
  '35405978', '35100576', '35405991', '35405984', '36783604',
  '36445251', '8526759',  '35405983', '34821103', '35405976',
  '37340988', '37283607', '36834297', '30452330', '35100573',
  '34974190', '34417801', '35013626', '36445249', '8526818',
  '31762082', '35405987', '31874395', '30159667', '3497809',
  '4173183',  '10529038', '5447787',  '1674666',  '5447800',
  '5535227',  '15369546', '5592272',  '3867513',  '32527428',
  '6650066',  '32498050', '30249823', '175696',   '29668943',
  '32527462', '4173176',  '8505251',  '7971603',  '5447785',
  '7446932',  '10037708', '2907034',  '1390602',  '35405965',
  '30465510', '33429378', '37945955', '32873419', '30695815',
  '30465514', '30541270', '30465511', '36242799', '31620451',
  '33038402', '33552021', '12626143', '33551936', '35405968',
  '31640355', '37954665', '17223872', '36641308', '29997421',
  '37945898', '31683727',
];

const FABRICS: readonly string[] = [
  // Fabric closeups, prints, weaves.
  '35633192', '8655018',  '18330807', '27787406', '8985981',
  '37439147', '14786739', '35273637', '33697674', '30518545',
  '20276506', '14484946', '17273203', '9103423',  '20145326',
  '34584333', '32463149', '32255817', '34710897', '27522720',
  '29625970', '18111538', '17273216', '34249450',
];

// Hero / editorial: a curated subset of the fashion pool that crops well
// to landscape.
const HERO_SHOTS: readonly string[] = [
  '20370167', '37616473', '37514997', '17192447', '36420121',
  '33939066', '36455561', '25907202', '32289598', '32853982',
  '35259733', '37340988', '37283607', '36834297', '30452330',
];

// FNV-1a, stable and fast for short ASCII seeds.
function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(pool: readonly string[], seed: string): string {
  return pool[hash(seed) % pool.length]!;
}

function pexels(id: string, w: number, h: number): string {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}&h=${h}&fit=crop&dpr=2`;
}

/** 400x400 portrait, used by AppAvatar */
export function avatarImage(seed: string): string {
  return pexels(pick(PORTRAITS, seed), 400, 400);
}
/** 600x800 portrait, designs + catalog preview tiles */
export function designImage(seed: string): string {
  return pexels(pick(FASHION_DESIGNS, seed), 600, 800);
}
/** 600x600 square, fabrics + catalog covers */
export function squareImage(seed: string): string {
  return pexels(pick(FABRICS, seed), 600, 600);
}
/** 900x450 landscape, hero slides */
export function landscapeImage(seed: string): string {
  return pexels(pick(HERO_SHOTS, seed), 900, 450);
}
