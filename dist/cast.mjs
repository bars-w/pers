// The persistent character key, body mechanics and facial proportions are independent.
import {getBeast} from './data.mjs';
const roleFrames={assault:0,tank:1,support:2,control:3};
export const frameFor=id=>roleFrames[getBeast(id)?.role];
const azimuth={4:.415,5:.662,6:-.735,7:.669,14:.761,17:-.197,20:-.832,22:.412,28:-.713,33:-.26,36:-.578,40:-.175,45:.376,51:.287,54:-.222,55:.19};
export const angleFor=id=>azimuth[id]??[1.206,-.46,-.31,-.149][frameFor(id)];
export const periodFor=id=>profiles[id]?.period??[2.4,2.8,2.4,1.8][frameFor(id)];
// Facial profile, coat, contrast, cloth, iris, breathing period, stance width,
// shift of pelvis, tilt of torso in the resting pose, character action.
const entries={
 4:[0,0xeaf9ff,0x437dbb,0x188c9e,0x3bccdf,2.01,.92,.032,-.087,'Взмах крыльев'],
 5:[2,0xc37840,0xffdca4,0x448749,0x76ce71,2.79,1.28,-.04,.073,'Поклон леса'],
 6:[0,0x8292ae,0x2d3e6e,0x364887,0x33cbff,2.31,.91,.097,-.128,'Волчий оскал'],
 7:[1,0x499266,0xcfee87,0x186c55,0xebca54,3.54,.87,-.085,.134,'Пробуждение мха'],
 14:[0,0xe33c24,0x641435,0x9b1923,0xffb122,2.66,1.04,-.05,.112,'Огненная угроза'],
 17:[2,0xc09061,0xffe6b2,0x2e9579,0x7dffdb,2.73,.79,.158,-.293,'Дозор'],
 20:[3,0xe9a33e,0x9c3d13,0x673587,0xffb71c,3.03,1.07,-.044,-.035,'Солнечный рык'],
 22:[2,0xffbd30,0x492733,0xda8323,0x64eafb,1.36,.74,.211,-.337,'Искристый взлёт'],
 28:[3,0xeeedde,0x99713e,0x4166be,0xe79826,2.86,.84,.162,-.197,'Взлёт грифона'],
 33:[0,0x373559,0x8770b0,0x6738ad,0xe582fd,2.17,1.01,-.012,.013,'Воронья тень'],
 36:[1,0xb3d9fc,0x4c79b6,0x1d6eac,0x2ab9fb,2.54,.94,.068,.017,'Ледяной прилив'],
 40:[2,0xc79aee,0x522060,0x9c439f,0xfe82dc,2.13,1.45,-.099,.056,'Лунный танец'],
 45:[3,0xfe9630,0x342133,0x7432b5,0x6bebff,1.93,1.09,-.093,.209,'Когти грома'],
 51:[2,0x89e4ff,0xfd8eb4,0x2084b9,0x7061ed,2.55,1.13,-.014,-.023,'Волна'],
 54:[0,0xfff8ef,0xcb163f,0xb3143e,0xff3861,3.22,1.67,-.125,.102,'Танец пяти хвостов'],
 55:[1,0x472135,0xc6321b,0xbd3020,0xff4930,2.12,1.22,-.167,.197,'Боевой вызов']
};
export const profiles=Object.fromEntries(Object.entries(entries).map(([id,[face,coat,accent,dye,iris,period,width,shift,lean,action]])=>
 [id,{face,coat,accent,dye,iris,period,width,shift,lean,action}]));

// Vertical centre, half-height and half-width, allowing for the moving
// extremities of the default idle and action views in the inspection booth.
export const framing={
 4:[1.457,1.581,1.936],5:[1.291,1.522,1.238],6:[.957,1.211,1.634],7:[1.216,1.471,1.491],
 14:[1.251,1.557,2.079],17:[1.441,1.586,1.372],20:[1.302,1.543,1.515],22:[1.27,1.337,1.064],
 28:[1.318,1.54,2.329],33:[1.279,1.509,1.751],36:[.942,1.172,1.737],40:[1.369,1.517,1.547],
 45:[1.083,1.316,1.316],51:[1.278,1.401,1.738],54:[1.337,1.526,1.704],55:[1.124,1.372,1.806]
};
