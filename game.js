'use strict';

const $ = (id) => document.getElementById(id);
const canvas = $('map');
const screen = canvas.getContext('2d');
const meadowSize = { width: 384, height: 240 };
const shadowSize = { width: 768, height: 480 };
const world = document.createElement('canvas');
world.width = shadowSize.width;
world.height = shadowSize.height;
const ctx = world.getContext('2d');
const shadowScenery = document.createElement('canvas');
shadowScenery.width = world.width;
shadowScenery.height = world.height;
const scenery = document.createElement('canvas');
scenery.width = meadowSize.width;
scenery.height = meadowSize.height;
let ink = scenery.getContext('2d');
const box = (x, y, w, h, color) => {
  ink.fillStyle = color;
  ink.fillRect(Math.round(x), Math.round(y), w, h);
};
const label = (text, x, y, color = '#fff0ff', size = 8) => {
  ink.font = 'bold ' + size + 'px monospace';
  ink.textAlign = 'center';
  ink.fillStyle = color;
  ink.fillText(text, x, y);
};

const stops = [
  { x: 88, y: 120, name: 'British Shorthair', title: 'A very proper purr', text: 'The gray British Shorthair blinks, stretches, and lets you scratch behind its ears. You found a heart!' },
  { x: 192, y: 86, name: 'Central Cee', title: 'Central Cee booth', text: 'The booth lights up and plays an original arcade beat. You found a heart!' },
  { x: 296, y: 120, name: 'Bambi', title: 'Bambi found you!', text: 'Bambi the poodle bounces over for a belly rub and drops a heart at your feet!' },
  { x: 192, y: 193, name: 'Birthday gift', title: 'Happy Birthday, Viona!', text: 'From purple skies to aqua trails, this little world was made just for you. Here’s to a year full of adventures, good music, and cuddles with Bambi!' },
];
const gift = stops[3];
const player = { x: 192, y: 152, facing: 1 };
const foundKeys = new Set();
const keys = new Map();
const route = [];
const moves = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
const note = $('note');
let pending, scene, camera, marker, chain = false, noteUntil = 0;
let opened = false;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let burst = -Infinity;

function tree(x, y, purple) {
  box(x + 4, y + 23, 5, 10, '#59446d');
  box(x - 9, y + 30, 30, 4, '#244c4d');
  box(x - 8, y + 9, 29, 15, purple ? '#5d4a84' : '#2d7972');
  box(x - 4, y + 4, 21, 21, purple ? '#8064a5' : '#3c9182');
  box(x + 1, y, 12, 17, purple ? '#9a7abb' : '#58ad95');
  box(x - 3, y + 10, 4, 3, '#a7b9b1');
  box(x + 12, y + 15, 3, 3, '#b8a2cc');
}

function stand(x, y, color, text) {
  box(x - 34, y + 4, 68, 36, '#372d50');
  box(x - 32, y + 7, 64, 30, '#594770');
  box(x - 28, y + 14, 56, 20, '#28253e');
  box(x - 35, y, 70, 5, '#d7b6ec');
  box(x - 39, y + 5, 78, 8, color);
  for (let i = -36; i < 38; i += 12) box(x + i, y + 5, 6, 8, '#ffffff38');
  box(x - 27, y - 10, 54, 11, '#352840');
  label(text, x, y - 2);
}

function paintScenery() {
  box(0, 0, 384, 240, '#326961');
  for (let y = 0; y < 240; y += 12) {
    for (let x = 0; x < 384; x += 12) {
      if ((x * 53 + y * 31) % 17 < 8) box(x, y, 12, 12, '#356e65');
      if ((x * 13 + y * 71) % 23 < 10) {
        box(x + 2, y + 4, 3, 1, '#549480');
        box(x + 4, y + 2, 1, 4, '#549480');
        if ((x + y) % 5 === 0) box(x + 4, y + 2, 2, 2, '#c49edb');
      }
    }
  }
  box(0, 0, 384, 11, '#231f38');
  box(0, 11, 384, 4, '#5e507d');
  box(174, 76, 36, 144, '#76719d');
  box(67, 117, 250, 33, '#76719d');
  box(179, 76, 26, 139, '#a29bbd');
  box(73, 121, 238, 24, '#a29bbd');
  for (let i = 81; i < 309; i += 13) box(i, 132 + i % 9, 4, 2, '#bfb0d1');
  for (let i = 89; i < 215; i += 11) box(181 + i % 17, i, 4, 2, '#bfb0d1');
  for (const [x, y, purple] of [[15,19,1],[44,23,0],[79,19,1],[113,15,0],[139,24,1],[235,17,1],[266,21,0],[298,15,1],[333,22,0],[359,26,1],[15,111,1],[343,108,0],[33,180,0],[75,192,1],[106,174,0],[252,183,0],[290,193,1],[339,177,1]]) tree(x, y, purple);
  box(0, 230, 384, 10, '#4b4774');
  box(0, 233, 384, 2, '#7b6caa');
  for (let i = 6; i < 384; i += 16) box(i, 227, 3, 10, '#9d84be');
  stand(88, 65, '#b287d6', 'CAT CAFE');
  stand(192, 34, '#7fdac8', 'CENTRAL CEE');
  stand(296, 65, '#b287d6', 'BAMBI');
  box(169, 207, 46, 10, '#5e537f');
  label('GIFT', 192, 215);
}

function pet(x, y, dog, time) {
  const offset = Math.floor(time / 450) % 4 === 0 ? 1 : 0;
  y += offset;
  const fur = dog ? '#e5c1a8' : '#a9b0c1';
  const shadow = dog ? '#a98183' : '#71768b';
  box(x - 13, y + 6, 26, 3, '#352d49');
  box(x - 10, y - 2, 19, 8, shadow);
  box(x - 9, y - 4, 16, 8, fur);
  box(x + 7, y - 5, 6, 3, shadow);
  box(x + 10, y - 8, 3, 4, fur);
  box(x - 14, y - 10, 13, 12, fur);
  box(x - 14, y - (dog ? 10 : 13), 4, dog ? 11 : 4, shadow);
  box(x - 5, y - (dog ? 10 : 13), 4, dog ? 11 : 4, shadow);
  if (dog) box(x - 11, y - 13, 7, 5, fur);
  box(x - 11, y - 6, 2, 2, '#302940');
  box(x - 6, y - 6, 2, 2, '#302940');
  box(x - 9, y - 2, 3, 2, '#51415a');
  box(x - 9, y + 5, 4, 2, fur);
  box(x + 3, y + 5, 4, 2, fur);
}

function portrait(x, y, walking, time) {
  const dark = '#251d2c';
  const step = walking ? (Math.floor(time / 110) % 2 ? 2 : -1) : 0;
  box(x - 11, y - 2, 22, 4, '#443958');
  for (const side of [-1, 1]) {
    const foot = x + (side < 0 ? -6 : 2);
    box(foot, y - 12, 4, 7, '#c88d77');
    box(foot, y - 8 + side * step, 4, 7, '#25263b');
    box(foot + 1, y - 7 + side * step, 2, 2, '#f492c5');
    box(foot + 1, y - 4 + side * step, 2, 2, '#f492c5');
    box(foot - 1, y - 2 + side * step, 6, 3, '#171725');
    box(foot - 1, y + 1 + side * step, 6, 1, '#b8afe0');
  }
  box(x - 7, y - 18, 14, 8, '#222438');
  box(x - 9, y - 14, 18, 4, '#222438');
  box(x - 4, y - 16, 1, 5, '#373a54');
  box(x + 3, y - 16, 1, 5, '#373a54');
  box(x + 5, y - 28, 6, 12, '#7653b8');
  const cardigan = hawkinsOutfit ? '#3d2547' : '#eca6c5';
  const pattern = hawkinsOutfit ? '#f34f61' : '#ffe2ec';
  box(x - 7, y - 29, 14, 12, cardigan);
  box(x - 9, y - 26, 4, 10, cardigan);
  box(x + 5, y - 26, 4, 10, cardigan);
  box(x - 9, y - 17, 3, 3, '#c88d77');
  box(x + 6, y - 17, 3, 3, '#c88d77');
  box(x - 3, y - 29, 6, 3, '#fff0ee');
  box(x - 7, y - 24, 3, 3, pattern);
  box(x + 3, y - 22, 3, 3, pattern);
  box(x, y - 23, 1, 5, '#ad658c');
  box(x - 11, y - 42, 6, 13, dark);
  box(x + 5, y - 42, 6, 13, dark);
  box(x - 8, y - 46, 16, 16, dark);
  box(x - 6, y - 42, 12, 12, '#d9a084');
  box(x - 7, y - 43, 9, 3, dark);
  box(x - 7, y - 41, 3, 2, dark);
  box(x - 4 + player.facing, y - 37, 2, 2, '#312238');
  box(x + 2 + player.facing, y - 37, 2, 2, '#312238');
  box(x - 1, y - 33, 3, 1, '#a25365');
  if (hawkinsOutfit) {
    box(x - 8, y - 18, 16, 2, '#c34562');
    box(x - 9, y - 14, 18, 3, '#5d344c');
    box(x - 3, y - 23, 7, 2, '#f34f61');
    box(x - 2, y - 21, 5, 1, '#f5bc96');
  }
  if (chain) {
    box(x - 4, y - 28, 1, 3, '#ffe494');
    box(x + 3, y - 28, 1, 3, '#ffe494');
    box(x - 3, y - 26, 6, 1, '#ffc35d');
    box(x - 1, y - 25, 3, 3, '#ffefac');
    if (Math.floor(time / 180) % 8 === 0) spark(x + 4, y - 25, '#fff8cc');
  }
  for (const bow of [-9, 6]) {
    box(x + bow - 1, y - 46, 3, 4, '#c9abf4');
    box(x + bow + 2, y - 45, 3, 4, '#efcaf5');
    box(x + bow + 1, y - 44, 2, 2, '#fff0fa');
  }
}


const music = $('music');
const sound = $('sound');
music.volume = 0.28;
let wantsMusic = true;
let musicRequest;
function startMusic() {
  if (!wantsMusic || !music.paused || musicRequest) return;
  const request = music.play();
  musicRequest = request;
  request.catch(() => {}).finally(() => {
    if (musicRequest === request) musicRequest = undefined;
    updateSound();
  });
}

function switchTrack(shadow) {
  music.pause();
  musicRequest = undefined;
  music.src = shadow ? 'upside-down.mp3' : 'soundtrack.mp3';
  startMusic();
}

function updateSound() {
  sound.setAttribute('aria-pressed', String(music.paused));
  sound.setAttribute('aria-label', music.paused ? 'Play music' : 'Mute music');
  sound.textContent = music.paused ? '♪' : '♫';
}
music.addEventListener('play', updateSound);
music.addEventListener('pause', updateSound);
sound.addEventListener('click', () => {
  wantsMusic = music.paused;
  if (wantsMusic) startMusic();
  else music.pause();
});
updateSound();

const [cat, rapperStop, dog] = stops;
const gate = { x: 345, y: 170, name: 'Stranger Things' };
const caches = [
  { x: 45, y: 76, name: 'Moonflower', type: 'flower' },
  { x: 147, y: 105, name: 'Aqua crystal', type: 'crystal' },
  { x: 240, y: 117, name: 'Purple mushroom', type: 'mushroom' },
  { x: 55, y: 174, name: 'Mossy stone', type: 'stone' },
  { x: 269, y: 203, name: 'Old lantern', type: 'lantern' },
];
const keySpots = [cat, rapperStop, ...caches];
let gateOpen = false;
let inShadow = false;
let hawkinsOutfit = false;
let outfitAt = -Infinity;
let transitionAt = -Infinity;
const exit = { x: 63, y: 189, name: 'Return Gate', hit: 22, height: 39 };
const max = { x: 190, y: 115, name: 'Max Mayfield', hair: '#e57a39', skin: '#ffbf9b', jacket: '#43858b', trim: '#ffd7a0' };
const crew = [
  max,
  { x: 553, y: 132, game: 'focus', name: 'Eleven', hair: '#3e2633', skin: '#e8a68e', jacket: '#8b4e83', trim: '#ec9fc6', text: 'Happy birthday, Viona. The lights feel brighter with you here.' },
  { x: 285, y: 112, game: 'radio', name: 'Dustin', hair: '#654135', skin: '#efb895', jacket: '#537e67', trim: '#f4c27a', cap: true, text: 'Happy birthday! My walkie is picking up... one very loud birthday party.' },
  { x: 174, y: 372, name: 'Lucas', hair: '#251e2a', skin: '#a66b52', jacket: '#a94b4a', trim: '#f2cb75', cap: true, text: 'Happy birthday, Viona! The clock at the Creel house gives me the creeps. Keep your favorite song close, okay?' },
  { x: 580, y: 369, name: 'Mike', hair: '#362633', skin: '#f1b6a1', jacket: '#62638e', trim: '#aaabc9', text: 'Happy birthday! Starcourt used to have the best ice cream. Meet you by Scoops Ahoy when the lights come back.' },
  { x: 435, y: 317, name: 'Will', hair: '#5d3d39', skin: '#f1b8a4', jacket: '#93724f', trim: '#dca46a', text: 'Mom once used Christmas lights and the alphabet to hear me from this side. Tonight those lights are for you. Happy birthday!' },
];
gift.x = 665;
gift.y = 415;

function enterWorld(shadow) {
  inShadow = shadow;
  switchTrack(shadow);
  transitionAt = performance.now();
  scene = undefined;
  sniffTarget = undefined;
  pending = undefined;
  route.length = 0;
  keys.clear();
  player.x = shadow ? 96 : 327;
  player.y = shadow ? 201 : 187;
  if (following) {
    bambi.x = player.x - 19;
    bambi.y = player.y + 5;
  }
  hint.hidden = shadow;
  document.querySelector('.game').classList.toggle('shadow-world', shadow);
  say(shadow ? 'The Upside Down' : 'Moonlight Meadow',
    shadow ? 'Find Max at Palace Arcade. Dustin and Eleven have challenges for you.' : 'You stepped back into the meadow.', 5000);
}
let following = false;
let sniffTarget;
const bambi = { x: dog.x, y: dog.y };
let keyFlash;
const hint = $('hint');

function say(title, text, duration = 4500) {
  $('note-title').textContent = title;
  $('note-text').textContent = text;
  note.hidden = false;
  noteUntil = performance.now() + duration;
}

function collectKey(spot) {
  if (foundKeys.has(spot)) return;
  foundKeys.add(spot);
  keyFlash = { x: spot.x, y: spot.y, start: performance.now() };
  $('score').querySelector('strong').textContent = foundKeys.size + ' / 7';
  if (sniffTarget === spot) sniffTarget = undefined;
  hint.disabled = foundKeys.size === 7;
}

hint.addEventListener('click', () => {
  startMusic();
  if (!following || foundKeys.size === 7) return;
  const available = keySpots.filter((spot) => !foundKeys.has(spot));
  sniffTarget = available.reduce((closest, spot) =>
    Math.hypot(player.x - spot.x, player.y - spot.y) < Math.hypot(player.x - closest.x, player.y - closest.y) ? spot : closest);
  say('Viona', 'Bambi, find a key! Follow her nose to ' + sniffTarget.name + '.');
});

function moveBambi(distance) {
  if (!following) return;
  const target = sniffTarget || player;
  const dx = target.x - bambi.x;
  const dy = target.y - bambi.y;
  const remaining = Math.hypot(dx, dy);
  const gap = sniffTarget ? 13 : 22;
  if (remaining <= gap) return;
  const step = Math.min(distance, remaining - gap);
  bambi.x += dx * step / remaining;
  bambi.y += dy * step / remaining;
}

function cacheArt(spot) {
  const { x, y, type } = spot;
  box(x - 7, y, 15, 2, '#254c50');
  if (type === 'flower') {
    box(x - 1, y - 10, 2, 10, '#7ecca6');
    box(x - 4, y - 12, 8, 5, '#d6a0f4');
    box(x - 1, y - 11, 2, 2, '#fff4af');
  } else if (type === 'crystal') {
    box(x - 5, y - 7, 11, 7, '#559aa3');
    box(x - 2, y - 13, 6, 12, '#a2f6e1');
  } else if (type === 'mushroom') {
    box(x - 2, y - 6, 4, 6, '#ded5eb');
    box(x - 7, y - 10, 14, 5, '#975cbf');
    box(x - 3, y - 10, 3, 2, '#e9b5f1');
  } else if (type === 'stone') {
    box(x - 6, y - 5, 12, 5, '#737c8a');
    box(x - 4, y - 8, 9, 4, '#a0a9b0');
    box(x - 4, y - 8, 5, 2, '#78b491');
  } else {
    box(x - 5, y - 11, 10, 11, '#694a70');
    box(x - 3, y - 9, 6, 7, '#f3a965');
    box(x - 1, y - 14, 3, 3, '#ad8099');
  }
}

function gateArt(time) {
  const { x, y } = gate;
  const pulse = !reduced.matches && Math.sin(time / 330) > 0;
  box(x - 29, y - 34, 58, 38, '#563049');
  box(x - 24, y - 41, 48, 42, '#311c3b');
  box(x - 16, y - 35, 32, 35, gateOpen ? '#684fac' : '#1a162f');
  box(x - 12, y - 34, 24, 34, gateOpen ? '#a284e2' : '#29182e');
  for (let i = -24; i <= 24; i += 8) {
    box(x + i, y - 34 + Math.abs(i / 4), 2, 35 - Math.abs(i / 4), gateOpen ? '#8b66d0' : '#a24f69');
  }
  for (let i = -3; i <= 3; i++) {
    box(x + i * 6 - 1, y - 17, 3, 3, i + 3 < foundKeys.size ? '#ffe59a' : '#604254');
  }
  spark(x - 28, y - 29, pulse ? '#ff8b9b' : '#974462');
  spark(x + 27, y - 13, pulse ? '#ff8b9b' : '#974462');
  label('STRANGER THINGS', x, y - 44, '#ffb3bc', 7);
}

function flashKey(time) {
  if (!keyFlash || time - keyFlash.start > 1600) return;
  const x = keyFlash.x;
  const y = keyFlash.y - 17 - Math.min(20, (time - keyFlash.start) * 0.024);
  box(x - 5, y - 2, 5, 5, '#ffdc77');
  box(x - 4, y - 1, 3, 3, '#8e5983');
  box(x, y, 7, 2, '#ffdc77');
  box(x + 4, y + 2, 2, 2, '#ffdc77');
  spark(x + 8, y - 3, '#fff6bd');
}
rapperStop.title = 'Central Cee';
rapperStop.text = 'Viona in the spot, whole block lights bright.\nAqua with the purple, birthday fit on sight.\nGold chain gleams when you step in the light.\nHappy birthday, Viona. The world’s yours tonight!';
cat.name = 'Misha';
cat.title = 'Viona';
cat.text = 'Hi, Misha!';
dog.title = 'Viona';
dog.text = 'Bambi, come follow me!';

function spark(x, y, color) {
  box(x - 2, y, 5, 1, color);
  box(x, y - 2, 1, 5, color);
}
function rapper(time, rapping) {
  const x = 192;
  const beat = reduced.matches ? 0 : Math.sin(time / (rapping ? 95 : 175));
  const y = 91 - Math.round(Math.abs(beat) * (rapping ? 4 : 2));
  const head = Math.round(beat * 2);
  box(x - 11, 91, 22, 3, '#423651');
  box(x - 8, y - 10, 7, 11, '#211d36');
  box(x + 1, y - 10, 7, 11, '#211d36');
  box(x - 10, y - 1, 9, 3, '#e9e4f6');
  box(x + 1, y - 1, 9, 3, '#e9e4f6');
  box(x - 10, y - 24, 20, 15, '#322850');
  box(x - 6, y - 24, 12, 14, '#514477');
  box(x - 7 + head, y - 35, 14, 12, '#f3c6a9');
  box(x - 8 + head, y - 36, 16, 5, '#251e36');
  box(x - 6 + head, y - 39, 12, 4, '#433458');
  box(x - 4 + head, y - 30, 2, 2, '#282037');
  box(x + 3 + head, y - 30, 2, 2, '#282037');
  box(x - 1 + head, y - 26, 3, rapping && Math.floor(time / 100) % 2 ? 2 : 1, '#643b46');
  box(x - 10 + head, y - 36, 15, 2, '#8c77ba');
  box(x - 7, y - 18, 14, 3, '#25223c');
  box(x + 4, y - 20, 2, 7, '#9fe5d6');
  box(x - 4, y - 23, 8, 2, '#ffe18d');
  box(x - 3, y - 22, 7, 1, '#ffe18d');
  box(x, y - 21, 2, 2, '#ffe18d');
  if (rapping) {
    box(x + 6, y - 22, 7, 3, '#514477');
    box(x + 10, y - 28, 3, 8, '#bdb3dc');
    box(x + 9, y - 29, 5, 3, '#202033');
    label('♪', x + 17, y - 34 + Math.sin(time / 120) * 3, '#ffe792', 12);
  }
}

function interact(stop) {
  if (!stop || busy()) return;
  if (caches.includes(stop)) {
    if (!foundKeys.has(stop)) {
      collectKey(stop);
      say(stop.name, 'You found a hidden key!');
    }
    return;
  }
  if (stop === gate) {
    const remaining = 7 - foundKeys.size;
    if (remaining) {
      say(gate.name, 'The gate is sealed. You need ' + remaining + (remaining === 1 ? ' more key.' : ' more keys.'));
    } else {
      gateOpen = true;
      enterWorld(true);
    }
    return;
  }
  if (stop === exit) {
    enterWorld(false);
    return;
  }
  if (crew.includes(stop)) {
    if (stop.game) {
      openChallenge(stop);
    } else if (stop === max) {
      if (!hawkinsOutfit) {
        hawkinsOutfit = true;
        outfitAt = performance.now();
      }
      say(max.name, 'Happy birthday, Viona! Every Hawkins adventurer needs a good jacket. This one’s yours. Try it on!', 7700);
    } else {
      say(stop.name, stop.text, 6500);
    }
    return;
  }
  if (stop === rapperStop && chain && !foundKeys.has(rapperStop)) {
    scene = { stop, start: performance.now(), duration: 5400, mic: true, stage: 0 };
    say('Viona', 'Pass me the mic. Let me try a verse!', 5500);
    return;
  }
  if (stop === cat) {
    const first = !foundKeys.has(cat);
    collectKey(cat);
    scene = { stop, start: performance.now(), duration: 2000 };
    say(cat.title, first ? 'Hi, Misha! There’s a key under your paw.' : cat.text);
    return;
  }
  if (stop === dog) {
    following = true;
    hint.disabled = foundKeys.size === 7;
    scene = { stop, start: performance.now(), duration: 2000 };
    say(dog.title, dog.text);
    return;
  }
  const time = performance.now();
  const givesChain = stop === rapperStop && !chain;

  if (stop === gift && !opened) {
    opened = true;
    burst = time;
  }
  scene = { stop, start: time, duration: givesChain ? 4600 : 2800, givesChain };
  say(stop.title, stop.text + (givesChain ? '\nThis gold chain is yours. Tap me again to try the mic.' : ''),
    stop === rapperStop ? 9000 : 11000);
}

function busy() {
  return challenge.open || scene?.mic || (scene?.givesChain && !chain);
}
function visitableStops() {
  if (inShadow) return [...crew, exit, gift];
  return [...stops.filter((stop) => stop !== gift && (stop !== dog || !following)), gate, ...caches];
}
function chooseTarget(x, y) {
  return visitableStops().find((stop) => {
    const top = stop.height ?? (stop === rapperStop || stop === gate ? 46 : stop === gift ? 23 : stop.type ? 15 : 38);
    const width = stop.hit ?? (stop === gate ? 30 : stop.type ? 13 : crew.includes(stop) ? 18 : 25);
    return Math.abs(x - stop.x) < width && y >= stop.y - top && y <= stop.y + 13;
  });
}
canvas.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || !camera) return;
  startMusic();
  if (busy()) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) * canvas.width / rect.width - camera.x) / camera.scale;
  const y = ((event.clientY - rect.top) * canvas.height / rect.height - camera.y) / camera.scale;
  const size = inShadow ? shadowSize : meadowSize;
  if (x < 0 || x > size.width || y < 0 || y > size.height) return;
  const stop = chooseTarget(x, y);
  route.length = 0;
  pending = stop;
  if (stop && Math.hypot(player.x - stop.x, player.y - stop.y) < 23) {
    interact(stop);
    pending = undefined;
    return;
  }
  const targetX = Math.max(12, Math.min(size.width - 12, stop?.x ?? x));
  const targetY = Math.max(50, Math.min(size.height - 16, stop ? stop.y + 12 : y));
  if (!inShadow && (player.y < 115 || targetY < 115)) route.push([player.x, 145], [targetX, 145]);
  route.push([targetX, targetY]);
  marker = { x: targetX, y: targetY, time: performance.now() };
});

window.addEventListener('keydown', (event) => {
  if (challenge.open) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (Object.hasOwn(moves, key)) {
    event.preventDefault();
    startMusic();
    route.length = 0;
    pending = undefined;
    keys.set(key, moves[key]);
  } else if (key === ' ' && event.target.tagName !== 'BUTTON') {
    event.preventDefault();
    startMusic();
    if (!event.repeat) interact(visitableStops().find(({ x, y }) => Math.hypot(player.x - x, player.y - y) < 24));
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
window.addEventListener('blur', () => keys.clear());

function walk(dx, dy) {
  if (dx) player.facing = Math.sign(dx);
  const size = inShadow ? shadowSize : meadowSize;
  player.x = Math.max(12, Math.min(size.width - 12, player.x + dx));
  player.y = Math.max(50, Math.min(size.height - 16, player.y + dy));
}
function move(distance) {
  if (busy()) return false;
  if (keys.size) {
    const dirs = new Set(keys.values());
    const dx = Number(dirs.has('right')) - Number(dirs.has('left'));
    const dy = Number(dirs.has('down')) - Number(dirs.has('up'));
    const length = Math.hypot(dx, dy);
    if (!length) return false;
    walk(dx * distance / length, dy * distance / length);
    return true;
  }
  if (!route.length) return false;
  const [x, y] = route[0];
  const dx = x - player.x;
  const dy = y - player.y;
  const length = Math.hypot(dx, dy);
  if (length <= distance || length < 0.1) {
    walk(dx, dy);
    route.shift();
    if (!route.length && pending) {
      interact(pending);
      pending = undefined;
    }
  } else {
    walk(dx * distance / length, dy * distance / length);
  }
  return true;
}

function present() {
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    screen.imageSmoothingEnabled = false;
  }
  const size = inShadow ? shadowSize : meadowSize;
  const scale = inShadow
    ? Math.max(width / 384, Math.min(height / 240, width / 224))
    : Math.max(width / 384, Math.min(height / 240, width / 250));
  const mapWidth = size.width * scale;
  const mapHeight = size.height * scale;
  const x = mapWidth <= width ? Math.round((width - mapWidth) / 2)
    : Math.round(Math.max(width - mapWidth, Math.min(0, width / 2 - player.x * scale)));
  const y = mapHeight <= height ? Math.round((height - mapHeight) / 2)
    : Math.round(Math.max(height - mapHeight, Math.min(0, height / 2 - player.y * scale)));
  camera = { x, y, scale };
  screen.fillStyle = inShadow ? '#100b16' : '#211b36';
  screen.fillRect(0, 0, width, height);
  screen.fillStyle = inShadow ? '#663341' : '#68548c';
  for (let row = 28; row < height; row += 27) {
    for (let col = row % 19; col < width; col += 29) screen.fillRect(col, row, 2, 2);
  }
  screen.drawImage(world, 0, 0, size.width, size.height, x, y, mapWidth, mapHeight);
  if (inShadow) drawMinimap(width, height);
}

const landmarks = [
  { x: 222, y: 62, w: 138, name: 'PALACE ARCADE', color: '#c7699c', type: 'arcade' },
  { x: 553, y: 82, w: 164, name: 'HAWKINS NATIONAL LAB', color: '#96cfc5', type: 'lab' },
  { x: 174, y: 331, w: 120, name: 'CREEL HOUSE', color: '#d4876e', type: 'house' },
  { x: 435, y: 276, w: 110, name: 'BYERS HOUSE', color: '#d5a171', type: 'byers' },
  { x: 595, y: 326, w: 150, name: 'STARCOURT MALL', color: '#c2a2eb', type: 'mall' },
  { x: 684, y: 202, w: 108, name: 'HAWKINS HIGH', color: '#db8a83', type: 'school' },
];

function drawLandmark({ x, y, w, name, color, type }) {
  const left = x - w / 2;
  const house = type === 'house' || type === 'byers';
  box(left - 9, y + 22, w + 18, 12, '#160f1b');
  box(left, y - 10, w, 38, house ? '#47303a' : '#342638');
  box(left - 4, y - 13, w + 8, 5, '#211725');
  if (house) {
    for (let row = 0; row < 20; row += 2) box(x - w / 2 + row * 2, y - 13 - row, w - row * 4, 3, '#241a29');
    box(x - 2, y - 31, 4, 10, '#633844');
    box(x + 24, y - 31, 8, 16, '#442d3a');
  } else {
    box(left + 8, y - 20, w - 16, 8, '#312238');
    box(left + 2, y - 12, w - 4, 2, color);
  }
  for (let col = left + 10; col < left + w - 12; col += 19) {
    if (Math.abs(col - x) < 14) continue;
    box(col, y + 4, 11, 13, '#1b1624');
    box(col + 2, y + 6, 7, 7, type === 'lab' ? '#3d6668' : '#633949');
    box(col + 5, y + 5, 1, 10, '#251e2b');
  }
  box(x - 12, y + 4, 24, 24, '#190f1c');
  box(x - 2, y + 6, 1, 19, '#6d4d62');
  box(x - 33, y - 7, 66, 9, '#281b2b');
  label(name, x, y, color, 8);
  if (type === 'arcade') {
    for (let i = 0; i < 13; i++) box(left + 7 + i * 10, y + 21, 3, 2, i % 2 ? '#ee8481' : '#8d5ea6');
    label('DIG DUG', x - 43, y + 32, '#ebbd67', 7);
  } else if (type === 'lab') {
    box(x - 54, y - 26, 3, 15, '#756a81');
    box(x - 61, y - 26, 17, 2, '#756a81');
    label('RESTRICTED', x + 51, y + 29, '#9cc5bc', 6);
  } else if (type === 'house') {
    box(x - 7, y + 9, 14, 18, '#523849');
    box(x - 4, y + 10, 8, 8, '#d4a686');
    box(x, y + 11, 1, 5, '#392532');
    box(x - 2, y + 15, 3, 1, '#392532');
  } else if (type === 'byers') {
    for (let i = 0; i < 13; i++) {
      const px = left + 7 + i * 8;
      box(px, y + 8 + Math.round(Math.sin(i) * 2), 3, 3, ['#dfa383', '#99d0b1', '#dc88b8'][i % 3]);
    }
    label('A B C D E F G', x, y + 19, '#dac5c5', 6);
  } else if (type === 'mall') {
    label('SCOOPS AHOY', x + 47, y + 28, '#a8cfdb', 7);
    box(x + 13, y + 17, 57, 2, '#544172');
  } else {
    label('TIGERS', x + 33, y + 27, '#e99d73', 6);
  }
}

function shadowBackdrop() {
  ink = shadowScenery.getContext('2d');
  box(0, 0, shadowSize.width, shadowSize.height, '#211826');
  for (let y = 0; y < shadowSize.height; y += 8) {
    for (let x = 0; x < shadowSize.width; x += 8) {
      const grit = (x * 53 + y * 31 + x * y) % 19;
      if (grit < 10) box(x, y, 8, 8, grit < 4 ? '#291925' : '#261e2d');
      if (grit > 13) box(x + 2, y + 3, 3, 1, '#463445');
    }
  }
  box(0, 0, 768, 39, '#17101d');
  box(0, 16, 768, 2, '#372031');
  box(0, 27, 768, 2, '#542533');
  for (let i = 0; i < 20; i++) {
    const x = i * 41 - 5;
    const h = 8 + (i * 13) % 22;
    box(x, 41 - h, 22 + i % 4, h, '#100d18');
    box(x + 4, 39 - h, 9, 3, '#100d18');
    box(x + 7, 49 - h, 2, 3, '#6d303d');
  }
  for (const y of [145, 391]) {
    box(0, y, 768, 25, '#392932');
    box(0, y, 768, 2, '#674043');
    box(0, y + 25, 768, 2, '#593740');
    for (let x = 4; x < 768; x += 18) box(x, y + 12, 8, 1, '#715052');
  }
  for (const x of [112, 370, 700]) {
    box(x, 69, 24, 385, '#392932');
    for (let y = 72; y < 454; y += 16) box(x + 11, y, 1, 6, '#62444d');
  }
  for (let i = 0; i < 42; i++) {
    const x = 13 + (i * 79) % 732;
    const y = 57 + (i * 83) % 403;
    const sign = i % 2 ? -1 : 1;
    for (let j = 0; j < 11; j++) {
      const vx = x + sign * j * 3;
      const vy = y - Math.round(Math.sin(j * 0.62) * 6) - j;
      box(vx, vy, 5, 4, '#211320');
      if (j % 3 === 0) box(vx + 2, vy - 4, 2, 7, '#6a3044');
    }
  }
  for (const landmark of landmarks) drawLandmark(landmark);
  for (const [x, y, title] of [[95,135,'PALACE ARCADE'],[374,141,'HAWKINS LAB'],[120,248,'CREEL HOUSE'],[365,286,'BYERS HOUSE'],[513,386,'STARCOURT MALL']]) {
    box(x - 1, y - 7, 2, 11, '#7b505a');
    box(x - 34, y - 14, 68, 9, '#362332');
    label(title, x, y - 7, '#ca96a4', 7);
  }
  ink = ctx;
}

function drawMinimap(width, height) {
  const mapWidth = Math.min(115, width / 4);
  const mapHeight = mapWidth * shadowSize.height / shadowSize.width;
  const x = width - mapWidth - 12;
  const y = height > 300 ? 64 : 55;
  screen.fillStyle = '#211523ed';
  screen.fillRect(x - 3, y - 3, mapWidth + 6, mapHeight + 6);
  screen.strokeStyle = '#a56272';
  screen.strokeRect(x - 3, y - 3, mapWidth + 6, mapHeight + 6);
  const points = [...landmarks.map((landmark) => ({...landmark, color:'#88566a'})),
    ...crew.filter((person) => person.game && !completed.has(person.game)).map((person) => ({...person, color:'#ffbf88'})),
    { ...exit, color: '#dd86aa' }, { ...gift, color: '#c7a6e9' }, { ...player, color: '#b5faea' }];
  for (const point of points) {
    screen.fillStyle = point.color;
    screen.fillRect(x + point.x / shadowSize.width * mapWidth - 1, y + point.y / shadowSize.height * mapHeight - 1, 3, 3);
  }
}

function crewArt(person) {
  const x = person.x;
  const y = person.y;
  box(x - 9, y, 18, 3, '#130f1b');
  box(x - 6, y - 9, 5, 10, '#292338');
  box(x + 1, y - 9, 5, 10, '#292338');
  box(x - 7, y, 6, 2, '#baaaae');
  box(x + 1, y, 6, 2, '#baaaae');
  box(x - 8, y - 22, 16, 14, person.jacket);
  box(x - 9, y - 21, 4, 12, person.jacket);
  box(x + 5, y - 21, 4, 12, person.jacket);
  box(x - 8, y - 16, 16, 2, person.trim);
  box(x - 1, y - 21, 2, 11, '#342a40');
  if (person === max) {
    box(x - 8, y - 35, 4, 17, '#a84736');
    box(x + 4, y - 35, 4, 17, '#b84b37');
    box(x - 7, y - 32, 2, 11, person.hair);
    box(x + 5, y - 33, 2, 12, person.hair);
  }
  box(x - 6, y - 35, 12, 14, person.skin);
  box(x - 7, y - 38, 14, 6, person.hair);
  box(x - 7, y - 32, 3, 4, person.hair);
  if (person.cap) {
    box(x - 7, y - 39, 13, 5, person.trim);
    box(x + 4, y - 36, 5, 2, person.jacket);
  }
  box(x - 3, y - 29, 2, 2, '#281e2a');
  box(x + 2, y - 29, 2, 2, '#281e2a');
  box(x - 1, y - 25, 3, 1, '#994b52');
  if (person === max) {
    box(x - 11, y + 4, 19, 2, '#d76853');
    box(x - 8, y + 6, 3, 2, '#a49aaf');
    box(x + 3, y + 6, 3, 2, '#a49aaf');
    if (!hawkinsOutfit) spark(x + 11, y - 33, '#ffb086');
  }
  label(person.name, x, y - 44, person === max ? '#ffc095' : '#e5c4db', 7);
  if (person.game) label(completed.has(person.game) ? '✓' : '◆', x + 14, y - 31, '#ffd295', 8);
}

function drawShadow(time) {
  ctx.drawImage(shadowScenery, 0, 0);
  const drift = reduced.matches ? 0 : time;
  for (let i = 0; i < 100; i++) {
    const x = (i * 97 + drift * (0.004 + (i % 4) * 0.002)) % shadowSize.width;
    const y = (i * 31 + drift * 0.009) % shadowSize.height;
    box(x, y, i % 7 === 0 ? 2 : 1, 1, i % 5 === 0 ? '#b7626a' : '#745363');
  }
  for (const y of [121, 211, 310, 419]) {
    box(0, y, shadowSize.width, 4, '#c494a51c');
    box(0, y + 4, shadowSize.width, 5, '#c494a510');
  }
  box(exit.x - 16, exit.y - 31, 32, 32, '#793647');
  box(exit.x - 11, exit.y - 27, 22, 27, '#362443');
  box(exit.x - 7, exit.y - 24, 14, 22, '#63436c');
  spark(exit.x, exit.y - 15, '#f0a3b4');
  label('RETURN GATE', exit.x, exit.y - 35, '#f3a5ab', 7);
  for (const person of crew) crewArt(person);
  if (following) {
    pet(bambi.x, bambi.y - 7, true, time);
    label('Bambi', bambi.x, bambi.y - 26, '#ffd4db');
  }
}

function drawGift(x, y) {
  box(x - 10, y - 10, 20, 15, '#8e66bd');
  box(x - 2, y - 8, 4, 13, '#9cf4df');
  const lift = opened ? 11 : 0;
  box(x - 12, y - 12 - lift, 24, 5, '#b991e6');
  box(x - 7, y - 16 - lift, 14, 4, '#c7ffed');
  if (opened) spark(x, y - 8, '#fff2a8');
  if (completed.size === 2) {
    box(x - 2, y - 52, 4, 34, '#f4a68045');
    spark(x, y - 52, '#fff2a8');
  }
  label('BIRTHDAY GIFT', x, y + 15, '#ffd2ec', 7);
}

const challenge = $('challenge');
const completed = new Set();
const board = $('challenge-board');
const feedback = $('challenge-feedback');
const retry = $('challenge-retry');
let activeChallenge;
let round;
let signalTimers = [];

function openChallenge(person) {
  activeChallenge = person;
  route.length = 0;
  keys.clear();
  note.hidden = true;
  resetChallenge();
  if (!challenge.open) challenge.showModal();
}

function resetChallenge() {
  signalTimers.forEach(clearTimeout);
  signalTimers = [];
  board.replaceChildren();
  feedback.textContent = '';
  retry.hidden = true;
  const radio = activeChallenge.game === 'radio';
  $('challenge-title').textContent = radio ? 'Dustin · Radio Relay' : 'Eleven · The Void';
  $('challenge-instructions').textContent = radio
    ? 'Watch the four radio channels light up. Then tap them back in order.'
    : 'Move three objects with your mind. First pick the one that tells time. Next pick the one that plays music. Last, pick the one that gives light.';
  const sequence = radio ? [Math.floor(Math.random() * 3), 0, 0, 0] : [2, 0, 4];
  if (radio) {
    for (let i = 1; i < sequence.length; i++) sequence[i] = (sequence[i - 1] + 1 + Math.floor(Math.random() * 2)) % 3;
  }
  round = { sequence, index: 0, ready: !radio };
  const labels = radio ? ['Channel 1', 'Channel 2', 'Channel 3'] : ['Cassette', 'Walkie', 'Clock', 'Skateboard', 'Lamp', 'Waffle'];
  const buttons = labels.map((text, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.disabled = radio;
    button.addEventListener('click', () => answerChallenge(index, buttons));
    board.append(button);
    return button;
  });
  if (!radio) return;
  round.ready = false;
  sequence.forEach((value, index) => {
    signalTimers.push(setTimeout(() => {
      buttons[value].dataset.lit = 'true';
      feedback.textContent = 'Channel ' + (value + 1);
    }, 350 + index * 710));
    signalTimers.push(setTimeout(() => { delete buttons[value].dataset.lit; }, 790 + index * 710));
  });
  signalTimers.push(setTimeout(() => {
    round.ready = true;
    feedback.textContent = 'Your turn.';
    for (const button of buttons) button.disabled = false;
    buttons[0].focus();
  }, 350 + sequence.length * 710));
}

function answerChallenge(value, buttons) {
  if (!round.ready) return;
  if (value !== round.sequence[round.index]) {
    feedback.textContent = 'The signal slipped. Give it another try!';
    round.ready = false;
    retry.hidden = false;
    retry.focus();
    return;
  }
  round.index++;
  buttons[value].setAttribute('aria-pressed', 'true');
  if (round.index < round.sequence.length) {
    feedback.textContent = round.index + ' / ' + round.sequence.length + ' correct';
    return;
  }
  round.ready = false;
  completed.add(activeChallenge.game);
  feedback.textContent = completed.size === 2
    ? 'Both challenges cleared! The birthday beacon is lit.'
    : 'Challenge cleared! One more signal to find.';
  if (completed.size === 2) burst = performance.now();
}

retry.addEventListener('click', resetChallenge);
$('challenge-close').addEventListener('click', () => challenge.close());
challenge.addEventListener('close', () => {
  signalTimers.forEach(clearTimeout);
  signalTimers = [];
});

let previous = 0;
let lastStatus = '';
function frame(time) {
  const elapsed = Math.min(time - previous, 40);
  const walking = move(elapsed * (inShadow ? 0.17 : 0.12));
  moveBambi(elapsed * (sniffTarget || inShadow ? 0.2 : 0.15));
  if (scene?.mic) {
    const age = time - scene.start;
    if (scene.stage === 0 && age >= 1200) {
      scene.stage = 1;
      say('Viona', 'Aqua on the beat, purple in the sky. Seven little keys and I’m aiming high!', 4000);
    }
    if (scene.stage === 1 && age >= 3900) {
      scene.stage = 2;
      collectKey(rapperStop);
      say('Central Cee', 'You smashed it, Viona. This key is yours!', 4500);
    }
  }
  previous = time;
  if (time >= noteUntil && !note.hidden) note.hidden = true;
  if (scene && time - scene.start >= scene.duration) {
    if (scene.givesChain) chain = true;
    scene = undefined;
  }
  const animated = scene && !reduced.matches;
  if (inShadow) {
    drawShadow(time);
    drawGift(gift.x, gift.y);
  } else {
    ctx.drawImage(scenery, 0, 0);
    const bounce = (stop) => animated && scene.stop === stop
      ? Math.round(Math.abs(Math.sin((time - scene.start) / 155)) * (stop === dog ? 10 : 4)) : 0;
    pet(88, 113 - bounce(cat), false, time);
    label('Misha', cat.x, cat.y - 30, '#eee0ff');
    if (animated && scene.stop === cat) {
      const stroke = Math.round(Math.sin(time / 130) * 3);
      box(cat.x - 6 + stroke, cat.y - 23, 7, 3, '#d9a084');
      box(cat.x + stroke, cat.y - 22, 4, 3, '#eca6c5');
    }
    pet(bambi.x, bambi.y - 7 - bounce(dog), true, time + 500);
    label('Bambi', bambi.x, bambi.y - 26 - bounce(dog), '#d0fff2');
    for (const cache of caches) cacheArt(cache);
    gateArt(time);
    if (sniffTarget) {
      const color = '#ffdf98';
      label('!', bambi.x + 12, bambi.y - 23, color, 12);
      spark(sniffTarget.x, sniffTarget.y - (sniffTarget.type ? 16 : 43), color);
    }
    flashKey(time);
    rapper(time, animated && scene.stop === rapperStop);
  }
  if (marker && time - marker.time < 550) {
    const size = Math.round(3 + (time - marker.time) / 100);
    ink.strokeStyle = '#b7fff0';
    ink.strokeRect(marker.x - size, marker.y - size, size * 2, size * 2);
  }
  if (animated && scene.stop === dog) {
    const progress = (time - scene.start) / scene.duration;
    for (let i = 0; i < 3; i++) {
      label('♥', bambi.x - 11 + i * 11, bambi.y - 24 - progress * (20 + i * 7), '#ffc2ef', 7 + i);
    }
  }
  if (scene?.givesChain) {
    const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (time - scene.start - 2900) / 1500));
    if (progress === 1) chain = true;
    const x = 200 + (player.x - 200) * progress;
    const y = 66 + (player.y - 25 - 66) * progress - Math.sin(progress * Math.PI) * 14;
    if (progress < 1) {
      box(x - 3, y - 1, 7, 2, '#ffdc77');
      box(x - 1, y + 1, 3, 3, '#fff3a7');
      spark(x + 5, y - 3, '#fff8cc');
    }
  }
  portrait(player.x, player.y, walking && !reduced.matches, time);
  if (scene?.mic && scene.stage < 2) {
    const progress = Math.min(1, (time - scene.start) / 1200);
    const x = 203 + (player.x + 8 - 203) * progress;
    const y = 64 + (player.y - 29 - 64) * progress;
    box(x, y, 3, 7, '#aaa6c1');
    box(x - 1, y - 2, 5, 4, '#272039');
    if (scene.stage === 1) label('♪', x + 7, y - 4, '#ffe59a', 9);
  }
  if (time - outfitAt < 1600 && !reduced.matches) {
    for (let i = 0; i < 6; i++) {
      const angle = (time - outfitAt) / 280 + i * Math.PI / 3;
      spark(player.x + Math.cos(angle) * 15, player.y - 24 + Math.sin(angle) * 18, '#ffc391');
    }
  }
  box(player.x - 16, player.y - 58, 32, 9, '#211830');
  label('Viona', player.x, player.y - 51, '#a8ffeb', 8);
  if (time - burst < 4200 && !reduced.matches) {
    for (let i = 0; i < 56; i++) {
      box((player.x + i * 73 % 230) - 115, player.y - 115 + (((time - burst) * (0.03 + (i % 7) * 0.009) + i * 31) % 133), 2, 3, ['#9cf4df', '#f4a7da', '#cfaff6'][i % 3]);
    }
  }
  if (time - transitionAt < 350 && !reduced.matches) {
    ink.fillStyle = 'rgba(20, 9, 23, ' + (1 - (time - transitionAt) / 350) + ')';
    ink.fillRect(0, 0, inShadow ? shadowSize.width : meadowSize.width, inShadow ? shadowSize.height : meadowSize.height);
  }
  const status = inShadow
    ? opened ? 'Happy Birthday, Viona! Use the return gate to head back.'
      : hawkinsOutfit ? 'Hawkins challenges: ' + completed.size + ' / 2. Explore the map or find your birthday gift.' : 'Find Max at Palace Arcade. Diamonds mark the two challenges.'
    : foundKeys.size === 7 ? 'All seven keys found! Tap the Stranger Things gate.' : 'Find seven keys to open the Stranger Things gate.';
  if (status !== lastStatus) {
    $('status').textContent = status;
    lastStatus = status;
  }
  present();
  requestAnimationFrame(frame);
}

paintScenery();
shadowBackdrop();
ink = ctx;
requestAnimationFrame(frame);









