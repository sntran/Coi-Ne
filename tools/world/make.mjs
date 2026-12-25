// Make the 3D pictures of the village.
//
//   node tools/world/make.mjs              all the pictures
//   node tools/world/make.mjs soi map:tall     some scenes
//
// The models are code (houses.js, nature.js, people.js, soi.js, and more). A browser draws them one time, and the app shows
// the pictures. So a phone does not have to draw one million triangles, and the pictures work offline.
// OUT names a different folder for a test. FAST=1 makes small and noisy pictures, to test a model. WORKERS is the number of browsers at the same time.

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadPlaywright, startServer, pool } from '../browser/common.mjs';

const PLACES = ['home', 'garden', 'library', 'bridge', 'dinh', 'banyan', 'market', 'school', 'workshop', 'car', 'rong', 'field'];
const ALL = [
  'map:tall', 'map:wide', ...PLACES.flatMap((id) => [`view:${id}:tall`, `view:${id}:wide`]),
  'icon', 'title:letters', 'title:soi', 'games', 'deeds', 'soi:happy,curious,thinking,sad', 'soi:angry,scared,surprised,sleepy', 'walk',
  'outside:tall', 'outside:wide', 'room', 'room:bed,rug,lamp,plant', 'room:table,chair,shelf,toys', 'room:hammock,drum,fishbowl,cat', 'room:star,frame,clock,kite',
  'snow:land', 'snow:more', 'snow:globe-frame', 'snow:tree,soi,gift', 'snow:cabin', 'snow:snow,ice,stone,wood,log', 'snow:brick,bamboo,sweet,glow', 'snow:pine,spruce,rock,bush', 'snow:post,logs,sign', 'snow:snowman,rabbit,bear,fox,squirrel', 'snow:cat,owl,dragon,cup', 'snow:penguin,reindeer', 'snow:seal,train,elephant',
  'snow:fir,lantern,campfire,firework,fence', 'snow:igloo,bell,candy,lamp', 'snow:globe,sled,cake,present',
  'mai:yard:tall', 'mai:yard:wide', 'mai:tree:tall', 'mai:tree:wide', 'mai:parts', 'mai:things', 'mai:hands', 'mai:ladybug,snail,butterfly,sparrow,dragonfly', 'mai:frog,mantis,rooster,goat', 'mai:soi,jar,calendar', 'mai:wall',
  'tao:carp:0', 'tao:carp:1', 'tao:carp:2', 'tao:dragon:0', 'tao:dragon:1', 'tao:dragon:2', 'tao:sky', 'tao:gate', 'tao:king', 'tao:palace:tall', 'tao:palace:wide', 'tao:start:tall', 'tao:start:wide',
  'hoa:street:tall', 'hoa:street:wide', 'hoa:boat', 'hoa:things:vantho,cuc,cuctim,maoga', 'hoa:things:huongduong,dongtien,chongchong,du', 'hoa:things:mai,tac,dua', 'hoa:things:giay,xuong,goat,banh', 'hoa:things:cong,long', 'hoa:things:co,nonla', 'hoa:people:be,chi', 'hoa:people:ong,ba', 'hoa:people:de,decon,soi',
  'dem:land:tall', 'dem:land:wide', 'dem:things', 'dem:people:ong,ba', 'dem:people:be,chi', 'dem:people:soi,de,decon',
  'lan:lion-0,lion-1', 'lan:lion-2,lion-3', 'lan:lion-4', 'lan:dia-0,dia-1,dia-2', 'lan:drum-0,drum-1', 'lan:luck-rau,luck-lixi,luck-chu,lixi,mo',
  'book:room', 'book:open,ground-grass,ground-sand,ground-yard', 'book:ground-coast,ground-water,ground-sea,bank,dike,flow,sack-1,sack-2,sack-3', 'book:hills,mountain,grove,hut,house-rich', 'book:palace,tree-dry,sun-big,clouds,clouds-dark,isle,gold-hill,rice',
  'book:khoai,khoai-sad,khoai-joy,khoai-carry,phuong,phuong-talk', 'book:phuong-stuck,ut,ut-joy,but,king,minuong', 'book:sontinh,thuytinh,thuytinh-angry,em,em-joy,em-ride', 'book:anh,anh-bag,anh-ride,anh-wet',
  'book:crow,crow-tired,crow-joy,crow-perch,crow-drink,sparrow,duck,stork', 'book:phoenix,phoenix-fly,phoenix-front', 'book:elephant,tusk,rooster,spur,horse,mane',
  'book:bam-1,bam-2,bam-3,bam-4,bam-5,ten-a,ten-b,pole-100,palm,sticks-1,sticks-2,sticks-3,sticks-4,sticks-5,pole', 'book:rock-1,rock-2,rock-3,stilt,basket,pouch-hang,pouch,big-bag,gold-1,gold-2,gold-3',
  'book:jar-back,jar-front,jar-low,cup-wide,cup-mid,cup-tall,cup-wide-back,cup-mid-back,cup-tall-back,stone-1,stone-2,stone-3,shell,leaf,feather,stick,ladle', 'book:khe-0,khe-1,khe-2,khe-3', 'book:sun,moon,bee,candy,wind,cold,cloud,cloud-rain,river,span,scissors',
  'book:vinh,ban,vinh-vui,vinh-lon,vinh-lon-vui,su,su-phuc', 'book:buoi,ho,thung-nuoc,thung-cat,sao,thuyen,thung-1,thung-2,thung-3,thung-5,can-1,can-2,can-5,can-10,to', 'book:lieu,lieu-vui,lieu-ngoi,mam,chung,chung-big,dia,noi,noi-xong,clock,hand-long,hand-short',
  'book:ba,ti,ti-vui,ti-nghi,ga,gacon,cho,cho-vui,chuong,mo,ech,chan', 'book:da,da-bay,cuoi,cuoi-nong,cuoi-ngu,cuoi-ngoi,vo,be-den,be-nhin', 'book:ground-moon,dat,trang,phase-0,phase-1,phase-2,phase-3,phase-4,phase-5,phase-6,phase-7',
];
const wanted = process.argv.slice(2);
const jobs = (wanted.length ? wanted : ALL).map((x) => x.split(':'));
const out = path.resolve(ROOT, process.env.OUT || 'pictures/world');
const { chromium } = await loadPlaywright();
const server = await startServer();
const problems = [];
// The places of the pieces, of the points, and of the things: data/world.json. A run of some scenes changes only their parts.
const dataFile = process.env.OUT ? path.join(out, 'world.json') : path.join(ROOT, 'data/world.json');
const world = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : {};
const keep = { title: (d) => { world.title = d; }, book: (d) => { world.book = { ...world.book, ...d }; }, map: (d, layout) => { (world.map ||= {})[layout] = d; }, view: (d, id, layout) => { ((world.views ||= {})[id] ||= {})[layout] = d; }, room: (d, names) => { if (names) world.things = { ...world.things, ...d }; else world.room = d; }, mai: (d, what, layout) => { const tet = (world.tet ||= {}); if (layout) (tet[what] ||= {})[layout] = d; else tet[what] = d; }, dem: (d, what, layout) => { (world.dem ||= {})[layout] = d; }, hoa: (d, what, layout) => { ((world.hoa ||= {})[what] ||= {})[layout] = d; }, tao: (d, what, layout) => { ((world.tao ||= {})[what] ||= {})[layout] = d; } };
fs.mkdirSync(out, { recursive: true });

await pool(jobs, Number(process.env.WORKERS || 2), async ([scene, ...args]) => {
  const start = Date.now();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(0);
    page.on('pageerror', (e) => problems.push(`${scene}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) problems.push(`${scene}: ${m.text().slice(0, 400)}`); });
    if (process.env.FAST) await page.addInitScript(() => { window.quality = { frames: 6, scale: 0.5 }; });
    await page.goto(`${server.url}tools/world/page.html`);
    await page.waitForFunction('window.ready', null, { timeout: 20000 });
    const { files, data } = await page.evaluate(([name, rest]) => window.make(name, ...rest), [scene, args]);
    // The icons of the app are PNG files in their own folder.
    const icons = process.env.OUT ? out : path.join(ROOT, 'icons');
    for (const [name, body] of files) fs.writeFileSync(name.endsWith('.png') ? path.join(icons, name) : path.join(out, `${name}.webp`), Buffer.from(body, 'base64'));
    if (data) keep[scene](data, ...args);
    console.log(`${[scene, ...args].join(':')}: ${files.length} pictures, ${Math.round((Date.now() - start) / 1000)} s`);
  } catch (e) {
    problems.push(`${scene}: ${e.message.slice(0, 600)}`);
  } finally {
    await browser.close();
  }
});
server.close();
if (Object.keys(world).length) fs.writeFileSync(dataFile, `${JSON.stringify(world, null, 1).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (_, list) => `[${list.replace(/\s+/g, ' ')}]`)}\n`);
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
