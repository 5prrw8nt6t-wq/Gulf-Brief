/* Theatres of armed conflict the brief tracks daily, and the actor names used to
 * read them. One rule governs this whole file: nothing here asserts who holds
 * ground. No free, licensed source publishes verified front lines for Yemen or
 * Sudan, and a painted map would look far more certain than the evidence is.
 * What is counted instead is reported transfers of control — ACLED's own coding
 * of a locality changing hands — which is a defensible measure of advance and
 * retreat, and is labelled as such on the page. */

export const THEATRES = [
  {
    key: 'yemen',
    // Names that place a news story in this theatre when its coordinate does
    // not. Deliberately narrow: bare 'Russia' or 'Putin' is not enough to make
    // a story Ukrainian, or a Russia-Serbia story would be swept in.
    mentions: /\b(yemen|yemeni|houthi|houthis|ansar allah|sanaa|sana'a|aden|hodeidah|hudaydah|taiz|marib|mokha|mocha|saada|hadramawt|socotra|bab al.?mandab)\b/i,
    // Only used to decide which of the day's news stories belong to this
    // theatre. It bounds nothing that the page asserts about control.
    bbox: { south: 12.0, north: 19.2, west: 41.8, east: 54.6 },
    acled_country: 'Yemen',
    iso: 'YE',
    name: { en: 'Yemen', ar: 'اليمن' },
    centre: { lat: 15.55, lng: 47.0, altitude: 0.55 },
    // Read in this order; the first pattern that matches an ACLED actor string wins.
    actors: [
      { id: 'houthi', name: { en: 'Houthi forces (Ansar Allah)', ar: 'قوات الحوثيين (أنصار الله)' },
        kind: 'non-state', match: /houthi|ansar allah/i },
      { id: 'stc', name: { en: 'Southern Transitional Council', ar: 'المجلس الانتقالي الجنوبي' },
        kind: 'non-state', match: /southern transitional council|\bstc\b|southern movement/i },
      { id: 'giants', name: { en: 'Giants Brigades', ar: 'ألوية العمالقة' },
        kind: 'non-state', match: /giants brigade|amalqa/i },
      { id: 'govt', name: { en: 'Yemeni government forces', ar: 'القوات الحكومية اليمنية' },
        kind: 'state', match: /military forces of yemen|presidential leadership council|hadi/i },
      { id: 'coalition', name: { en: 'Saudi-led coalition', ar: 'التحالف بقيادة السعودية' },
        kind: 'state', match: /military forces of saudi arabia|military forces of the united arab emirates/i },
      { id: 'aqap', name: { en: 'AQAP', ar: 'تنظيم القاعدة في جزيرة العرب' },
        kind: 'non-state', match: /aqap|al qaeda/i },
      { id: 'is', name: { en: 'Islamic State', ar: 'تنظيم الدولة الإسلامية' },
        kind: 'non-state', match: /islamic state/i },
      { id: 'us_uk', name: { en: 'US and UK forces', ar: 'القوات الأمريكية والبريطانية' },
        kind: 'state', match: /military forces of the united states|military forces of the united kingdom/i },
    ],
  },
  {
    key: 'sudan',
    // Names that place a news story in this theatre when its coordinate does
    // not. Deliberately narrow: bare 'Russia' or 'Putin' is not enough to make
    // a story Ukrainian, or a Russia-Serbia story would be swept in.
    mentions: /\b(sudan|sudanese|khartoum|omdurman|darfur|el fasher|al.?fashir|nyala|rsf|rapid support forces|port sudan|kordofan|wad madani|el obeid|zalingei|geneina)\b/i,
    // Only used to decide which of the day's news stories belong to this
    // theatre. It bounds nothing that the page asserts about control.
    bbox: { south: 8.0, north: 23.2, west: 21.5, east: 38.8 },
    acled_country: 'Sudan',
    iso: 'SD',
    name: { en: 'Sudan', ar: 'السودان' },
    centre: { lat: 15.2, lng: 30.0, altitude: 0.55 },
    actors: [
      { id: 'rsf', name: { en: 'Rapid Support Forces', ar: 'قوات الدعم السريع' },
        kind: 'non-state', match: /rapid support forces|\brsf\b/i },
      { id: 'saf', name: { en: 'Sudanese Armed Forces', ar: 'القوات المسلحة السودانية' },
        kind: 'state', match: /military forces of sudan/i },
      { id: 'joint_force', name: { en: 'Darfur joint force', ar: 'القوة المشتركة لدارفور' },
        kind: 'non-state', match: /joint force|darfur joint/i },
      { id: 'splmn', name: { en: 'SPLM-N', ar: 'الحركة الشعبية لتحرير السودان-شمال' },
        kind: 'non-state', match: /splm-n|sudan people's liberation movement-north/i },
      { id: 'shield', name: { en: 'Sudan Shield Forces', ar: 'قوات درع السودان' },
        kind: 'non-state', match: /sudan shield/i },
    ],
  },
  {
    key: 'ukraine',
    // Names that place a news story in this theatre when its coordinate does
    // not. Deliberately narrow: bare 'Russia' or 'Putin' is not enough to make
    // a story Ukrainian, or a Russia-Serbia story would be swept in.
    mentions: /\b(ukraine|ukrainian|kyiv|kharkiv|donetsk|luhansk|zaporizh\w*|kherson|crimea|crimean|mariupol|odesa|odessa|bakhmut|pokrovsk|kupiansk|donbas|kramatorsk|sloviansk|sevastopol|melitopol)\b/i,
    // Only used to decide which of the day's news stories belong to this
    // theatre. It bounds nothing that the page asserts about control.
    bbox: { south: 43.0, north: 53.5, west: 21.5, east: 41.0 },
    acled_country: 'Ukraine',
    iso: 'UA',
    name: { en: 'Ukraine', ar: 'أوكرانيا' },
    centre: { lat: 48.4, lng: 35.8, altitude: 0.5 },
    actors: [
      { id: 'russia', name: { en: 'Russian forces', ar: 'القوات الروسية' },
        kind: 'state', match: /military forces of russia/i },
      { id: 'ukraine', name: { en: 'Ukrainian forces', ar: 'القوات الأوكرانية' },
        kind: 'state', match: /military forces of ukraine/i },
      { id: 'wagner', name: { en: 'Wagner Group', ar: 'مجموعة فاغنر' },
        kind: 'non-state', match: /wagner/i },
      { id: 'dpr_lpr', name: { en: 'DPR and LPR forces', ar: 'قوات جمهوريتي دونيتسك ولوغانسك' },
        kind: 'non-state', match: /donetsk people's republic|luhansk people's republic/i },
    ],
  },
];

/* ACLED codes a locality changing hands as one of two sub-event types under
 * Battles. In both, actor1 is the side that took the place and actor2 the side
 * that lost it. That asymmetry is the whole basis of the advance/retreat count. */
export const TRANSFER_SUBTYPES = new Set([
  'Government regains territory',
  'Non-state actor overtakes territory',
]);

export function actorIdFor(theatre, name) {
  if (!name) return null;
  for (const a of theatre.actors) if (a.match.test(name)) return a.id;
  return null;
}

export function theatreByKey(key) {
  return THEATRES.find((t) => t.key === key) || null;
}
