// What a boss's core does to the ship that carries it. One hue for the glass and for the blood of
// the cabin, one for the lamps and the light lines. No core: the ship's own violet and cyan.
//   glass, lamp: the hull, in linear light     blood, hot, trim: the cabin, as it is shown
export const STOCK={glass:[.37,.05,1],lamp:[0,.86,1]};
export const LIVERY={
  quantize:    {mark:1,glass:[.42,1,.03],  lamp:[1,.62,.05],  blood:[.60,1,.05],  hot:[.40,.50,.25],trim:[1,.62,.10]},
  hexSaw:      {mark:2,glass:[.01,.72,.80],lamp:[.42,.92,1],  blood:[.02,.84,.92],hot:[.55,.50,.40],trim:[.58,.90,1]},
  triLaser:    {mark:3,glass:[1,.075,.02], lamp:[1,.34,.03],  blood:[1,.16,.02],  hot:[.30,.62,.12],trim:[1,.50,.13]},
  prismGuard:  {mark:4,glass:[.52,.09,1],  lamp:[.74,.58,1],  blood:[.50,.16,1],  hot:[.45,.45,.45],trim:[.78,.68,1]},
  eventHorizon:{mark:5,glass:[1,.52,.05],  lamp:[.50,.10,1],  blood:[1,.62,.10],  hot:[.30,.50,.55],trim:[.60,.20,1]},
  phantomStep: {mark:6,glass:[.16,.52,1],  lamp:[1,.60,.20],  blood:[.26,.66,1],  hot:[.50,.42,.30],trim:[1,.70,.32]},
  bigBang:     {mark:7,glass:[1,.045,.40],  lamp:[.40,.54,1],  blood:[1,.86,.82],  hot:[.25,.30,.45],trim:[1,.34,.66]},
  starWarrior: {mark:8,glass:[.03,1,.30],  lamp:[.62,1,.12],  blood:[.06,1,.42],  hot:[.55,.40,.40],trim:[.72,1,.30]}
};
// Hyperdrive runs in a frame of the game's own page: the core, the finish and the song are all on that page.
export const near=k=>{try{return window[k]??window.parent[k]}catch{}};
export const coreNow=()=>{const id=near('shipCore')?.();return LIVERY[id]?id:null};
export const finishNow=()=>near('craftFinish')?.()||0;
