/* =====================================================================
   SHOPS: take items off the shelves
   Gas station marts (built in gas-stations.js) and the walk-in shops
   with shelves, racks, flowers or screens get a spot by the shelves
   where you can pay for something or just take it. Taking it while the
   attendant is there and watching is shoplifting: they shout, the
   alarm goes and the police are called.
   ===================================================================== */
try {
  const GOODS = {
    mart: [['Energy drink', 18, 25], ['Chips and a soda', 20, 30], ['Sandwich', 35, 40], ['First aid spray', 60, 10], ['Coffee', 12, 15]],
    shelves: [['Snacks', 15, 25], ['A bottle of water', 10, 12], ['Bread and cheese', 25, 35]],
    flowers: [['A bouquet', 5, 0]],
    racks: [['A jacket', 0, 0], ['A cap', 0, 0]],
    screens: [['Headphones', 0, 0], ['A phone charger', 0, 0]],
  };
  const PRICE = { mart: 12, shelves: 10, flowers: 10, racks: 45, screens: 60 };
  function give(kind) {
    const [name, hp, food] = pick(GOODS[kind] || GOODS.mart);
    if (hp) P.hp = Math.min(MAX_HP, P.hp + hp);
    if (food && typeof feed13 === 'function') feed13(food);
    if (kind === 'racks' && typeof outfit === 'function') outfit('New look');
    return name;
  }
  function watcher(x, z) {
    return peds.find(p => p.staff && !p.dead && !p.flee && !p.foe && Math.hypot(p.x - x, p.z - z) < 12);
  }
  function take(spot) {
    if (spot.cool > performance.now()) return banner('', 'The shelf here is empty for now', '#ffb347', 1.4);
    spot.cool = performance.now() + 45000;
    const name = give(spot.kind), seen = watcher(spot.x, spot.z);
    SFX.hiss(.18, .2, 'bandpass', 2400, 1600, 1.2);
    if (seen) {
      say(spot.kind === 'mart' ? 'Attendant' : 'Clerk', pick(['Hey! You have to pay for that!', 'Shoplifter!', 'Put that back!']));
      SFX.alarm(); setWanted(Math.max(wanted, 1)); scare(spot.x, spot.z, 14);
      banner('Shoplifting', name + ' taken · the police are called', '#ff6b7a', 2.2);
    } else banner(name, 'Taken without paying · nobody saw', '#8ff0a4', 1.8);
  }
  function buy(spot) { const name = give(spot.kind); SFX.till(); banner(name, 'Bought · $' + spot.price, '#8ff0a4', 1.6); }
  const spotsMade = [];
  function addShelf(x, z, kind, name) {
    const s = { x, z, kind, name, cool: 0, price: PRICE[kind] || 10 };
    spotsMade.push(s);
    activity(x, z, `Buy ${kind === 'mart' ? 'snacks' : 'something'} · ${name}`, s.price, () => buy(s), 1.4);
    activity(x + .9, z + .9, `Take it without paying · ${name}`, 0, () => take(s), 1.1);
  }
  for (const m of window.__martShelves || []) addShelf(m.x, m.z, 'mart', m.name + ' Mart');
  for (const u of units) {
    const style = KIND[u.kind] && KIND[u.kind][8];
    if (!GOODS[style] || style === 'mart') continue;
    const x = u.cx - 3.8 + .95, z = u.f + u.s * 8;
    if (!collide({ x, z }, .5)) addShelf(x, z, style, u.name);
  }
  window.__shopItems = spotsMade;
} catch (e) { console.error('shop-upgrade: this feature failed to start and is off', e); }
