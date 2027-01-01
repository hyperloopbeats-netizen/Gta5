/* ================================================================================
   SHOP STATS: Gill & Son shows damage, fire rate and range beside each gun, as bars
   scaled against the strongest gun in the game
   ================================================================================ */
{
  const stat = {
    Damage: w => w.dmg * (w.pellets || 1),
    'Fire rate': w => 1 / w.rate,
    Range: w => w.range,
  };
  const guns = () => WEAPONS.filter((w, i) => i > 0 && w.dmg && w.rate && w.range);
  const _openShopStats = openShop;
  openShop = (k, msg) => {
    _openShopStats(k, msg);
    if (k !== 'guns') return;
    const top = Object.fromEntries(Object.entries(stat).map(([n, f]) => [n, Math.max(...guns().map(f))]));
    [...$('shoplist').children].forEach((b, i) => {
      const s = SHOPS[k][i], w = s && s[3] !== undefined && WEAPONS[s[3]];
      if (!w || !w.dmg) return;
      const box = document.createElement('span'); box.className = 'gunstats';
      for (const [n, f] of Object.entries(stat)) {
        const v = clamp(f(w) / top[n], .04, 1);
        box.insertAdjacentHTML('beforeend', `<span title="${n}">${n}<i><b style="width:${Math.round(v * 100)}%"></b></i></span>`);
      }
      b.appendChild(box);
    });
  };
}
