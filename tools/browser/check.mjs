// The layout check. It runs in the page, and returns a list of problems.
// It finds controls that are too small, outside the screen, or covered by other controls, and
// pictures that controls cover. Some overlaps are on purpose: placed pieces, stickers, sticks.
export const layoutCheck = ({ route, mayScroll }) => {
      const res = [];
      for (const n of document.querySelectorAll('#caption, .caption, .burst, .soi-pop')) n.style.display = 'none';
      const de = document.documentElement;
      if (!mayScroll && (de.scrollHeight > innerHeight + 2 || de.scrollWidth > innerWidth + 2)) res.push(`page scrolls ${de.scrollWidth}x${de.scrollHeight}`);
      const shown = (n) => {
        const r = n.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        for (let p = n; p && p.nodeType === 1; p = p.parentElement) {
          const cs = getComputedStyle(p);
          if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false;
        }
        return true;
      };
      // The text on a page of the calendar must fit between its edges.
      for (const n of document.querySelectorAll('.cal-page :is(.cal-head, .cal-moon) :is(span, small)')) {
        const r = n.getBoundingClientRect(), edge = n.closest('.cal-page').getBoundingClientRect();
        if (r.left < edge.left + 1 || r.right > edge.right - 1) res.push(`cut text "${n.textContent}"`);
      }
      const name = (n) => (n.className && typeof n.className === 'string' ? n.className.split(' ').filter(Boolean).slice(0, 2).join('.') : n.tagName.toLowerCase()) || n.tagName.toLowerCase();
      // The touch area of a full book page is under the round buttons, on purpose.
      const controls = [...document.querySelectorAll('button, [role=button], a[href]')].filter(shown).filter((n) => !n.closest('.overlay') && !n.disabled && !n.matches('.bk-spot.is-wide, .bk-spot.is-near'))
        // A row of cards that scrolls: the check looks at the cards that the row shows completely.
        .filter((n) => {
          const row = n.closest('.sn-cards')?.getBoundingClientRect(), r = n.getBoundingClientRect();
          return !row || (r.left > row.left - 2 && r.right < row.right + 2);
        });
      // The near places of a book (the hours of a clock) share the page: a touch goes to the nearest middle. So the middles must be on the
      // screen, and the finger must have room between them.
      const middles = [...document.querySelectorAll('.bk-spot.is-near')].map((n) => { const r = n.getBoundingClientRect(); return { id: n.dataset.spot, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      middles.forEach((a, i) => {
        if (a.x < 12 || a.x > innerWidth - 12 || a.y < 12 || a.y > innerHeight - 12) res.push(`outside place ${a.id}`);
        for (const b of middles.slice(i + 1)) if (Math.hypot(a.x - b.x, a.y - b.y) < 42) res.push(`places ${a.id} and ${b.id} are only ${Math.round(Math.hypot(a.x - b.x, a.y - b.y))} px apart`);
      });
      const isControl = (n) => n && n.closest && n.closest('button, [role=button], a[href]');
      for (const c of controls) {
        const r = c.getBoundingClientRect();
        // The places of the map can be near to each other and near to the edge. A tap goes to the nearest place (see
        // js/core/map.js). So the middle must be free, and 56 px of the place must be on the screen.
        if (c.matches('.w-spot')) {
          const x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
          const wide = Math.min(r.right, innerWidth) - Math.max(r.left, 0), high = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
          if (wide < 56 || high < 56) res.push(`outside ${name(c)} ${c.dataset.place}`);
          else if (!c.contains(hit)) res.push(`covered ${name(c)} ${c.dataset.place} by ${name(hit)}`);
          continue;
        }
        // The child can put the things of the room near to each other or on the rug. The part that takes the touch must
        // be 80 px or more, and the child must be able to tap it at one of 25 points.
        if (c.matches('.w-thing')) {
          const n = c.querySelector('.w-thing-near').getBoundingClientRect();
          if (n.width < 79 || n.height < 79) res.push(`small ${name(c)} ${Math.round(n.width)}x${Math.round(n.height)}`);
          const free = Array.from({ length: 25 }, (_, k) => [0.1 + 0.2 * (k % 5), 0.1 + 0.2 * Math.floor(k / 5)])
            .filter(([fx, fy]) => c.contains(document.elementFromPoint(n.left + n.width * fx, n.top + n.height * fy)));
          if (free.length < 5) res.push(`covered ${name(c)} ${25 - free.length}/25`);
          continue;
        }
        // The things of the snow island stand near to each other, and the view of the island moves. A tap goes to the thing
        // at that place (see thingAt in js/logic/snow.js). The part that takes the touch must be 80 px or more.
        if (c.matches('.sn-thing')) {
          const n = c.querySelector('.sn-touch').getBoundingClientRect();
          if (n.width && (n.width < 79 || n.height < 79)) res.push(`small ${name(c)} ${Math.round(n.width)}x${Math.round(n.height)}`);
          continue;
        }
        // The leaves and the flowers of the mai tree are near to each other. A tap goes to the nearest one (see js/games/tet.js).
        // The same is true for the family in the last evening (see js/games/giaothua.js).
        // The part that takes the touch must be 80 px or more, and its middle must be free.
        if (c.matches('.tt-place, .gt-place')) {
          const x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
          if (r.width < 79 || r.height < 79) res.push(`small ${name(c)} ${c.dataset.key}`);
          if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) res.push(`outside ${name(c)} ${c.dataset.key}`);
          else if (!hit?.closest('.tt-place, .gt-place')) res.push(`covered ${name(c)} ${c.dataset.key} by ${name(hit)}`);
          continue;
        }
        const badge = c.classList.contains('lang-badge');
        // The pebble in a lò cò square is only a picture in the square.
        // A tap near a weed or a hole of the roof goes to the nearest one (see js/core/repair.js). A tap near a part of the
        // body goes to the nearest part (see js/games/body.js).
        // The 7 x 7 Go board is for older children (levels 5 and 6). Its places can be 44 px, the usual
        // smallest touch size, so that the board fits on a phone.
        const min = c.matches('.go-board.is-large .go-spot') ? 44 : 56;
        // A small picture can have a larger touch area around it that you cannot see (::after).
        const more = getComputedStyle(c, '::after'), extra = more.content !== 'none' && more.position === 'absolute' && more.pointerEvents !== 'none';
        const wide = Math.max(r.width, extra ? parseFloat(more.width) || 0 : 0), high = Math.max(r.height, extra ? parseFloat(more.height) || 0 : 0);
        if (!badge && !c.matches('.loco-square .loco-pebble, .w-weed, .w-hole, .bp-hit') && (wide < min || high < min)) res.push(`small ${name(c)} ${Math.round(wide)}x${Math.round(high)}`);
        // A placed piece is done: only its shape shows, and its box can reach past the edge.
        if (c.matches('.is-placed')) continue;
        if (r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2) {
          if (!(mayScroll && r.bottom > innerHeight)) res.push(`outside ${name(c)}`);
          continue;
        }
        // A large control (for example a picture to color) gets a grid of points.
        const big = r.width * r.height > 20000;
        // The mai tree of the calendar has empty corners, and the snow globe stands in one of them. So only its middle counts.
        const pts = c.matches('.cal-tree') ? [0.35, 0.5, 0.65].flatMap((x) => [0.3, 0.5, 0.7].map((y) => [x, y])) : big
          ? Array.from({ length: 25 }, (_, k) => [0.1 + 0.2 * (k % 5), 0.1 + 0.2 * Math.floor(k / 5)])
          : [[0.5, 0.5], [0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]];
        let covered = 0;
        let by = '';
        for (const [fx, fy] of pts) {
          const x = r.left + r.width * fx; const y = r.top + r.height * fy;
          const hit = document.elementFromPoint(x, y);
          if (!hit || c.contains(hit) || hit.contains(c)) continue;
          const hc = isControl(hit);
          if (hc && hc !== c && !c.contains(hc)) {
            if (hc.classList.contains('lang-badge') || c.classList.contains('lang-badge')) continue;
            covered += 1; by = name(hc);
          }
        }
        if (c.matches('.is-placed, .cc-stick, .bp-hit')) covered = 0;
        if (covered >= 2) res.push(`covered ${name(c)} ${covered}/${pts.length} by ${by}`);
      }
      // Geometric overlap, whatever is on top.
      const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      const area = (r) => Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);
      const boxes = controls.filter((c) => !c.matches('.lang-badge, .w-spot, .w-thing, .sn-thing, .tt-place, .gt-place, .bp-hit, .cal-tree')).map((c) => ({ c, r: c.getBoundingClientRect() }));
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]; const bb = boxes[j];
        if (a.c.contains(bb.c) || bb.c.contains(a.c)) continue;
        if (a.c.matches('.is-placed') && bb.c.matches('.is-placed')) continue;
        // Any stick is a right answer in Chơi chuyền, so sticks may touch.
        if (a.c.matches('.cc-stick') && bb.c.matches('.cc-stick')) continue;
        const o = inter(a.r, bb.r);
        if (o > 0.12 * Math.min(area(a.r), area(bb.r))) res.push(`overlap ${name(a.c)} / ${name(bb.c)}`);
      }
      // Pictures in the stage: the painted box (an svg can paint outside its box).
      const stage = document.querySelector('.stage');
      if (stage) {
        for (const pic of stage.querySelectorAll('svg, img, canvas')) {
          if (pic.ownerSVGElement || !shown(pic) || isControl(pic)) continue;
          // The snow island is larger than the screen, and the snow falls over all of it. The buttons are over both.
          if (pic.closest('.sn-land, .sn-fx')) continue;
          let r = pic.getBoundingClientRect();
          if (area(r) < 8000) continue;
          // The picture of the snow globe has an empty edge at the left and at the right: a tenth of its width.
          if (pic.matches('.sg-frame')) r = { left: r.left + r.width * 0.1, top: r.top, right: r.right - r.width * 0.1, bottom: r.bottom };
          // The landscape of the sticker book and the picture of a story go on behind their frame, and the frame cuts them. So the box is the frame.
          if (pic.tagName.toLowerCase() === 'svg' && !(pic.matches('.sticker-scene, .story-picture > svg') && getComputedStyle(pic.parentElement).overflow === 'hidden')) {
            try {
              const g = pic.getBBox(); const m = pic.getScreenCTM();
              if (m && g.width) {
                const p = { left: m.e + g.x * m.a, top: m.f + g.y * m.d, right: m.e + (g.x + g.width) * m.a, bottom: m.f + (g.y + g.height) * m.d };
                if (p.bottom > r.bottom + 12 || p.top < r.top - 12 || p.left < r.left - 12 || p.right > r.right + 12) res.push(`drawing outside its box ${name(pic.parentElement)}`);
                r = { left: Math.min(r.left, p.left), top: Math.min(r.top, p.top), right: Math.max(r.right, p.right), bottom: Math.max(r.bottom, p.bottom) };
              }
            } catch {}
          }
          // The paper and the ground of a book are wider than the screen, and the places for the things lie on them.
          if (pic.closest('.pu-base, .pu-turn, .pu-ground')) continue;
          if (r.top < -2 || r.left < -2 || r.bottom > innerHeight + 2 || r.right > innerWidth + 2) res.push(`picture off screen ${name(pic.parentElement)}`);
          for (const { c, r: cr } of boxes) {
            if (c.contains(pic) || pic.contains(c)) continue;
            // Pieces and stickers lie on their board on purpose.
            if (c.matches('.sb-piece, .sticker-placed, .sort-item.is-sorted, .rr-number, .oaq-arrow, .nuna-leg')) continue;
            // The lines of the Go board and the chess pieces lie on the board squares. Taps go through them.
            if (pic.closest('.go-lines, .chess-piece')) continue;
            // The rope of Nhảy dây is drawn over all the stage. Taps go through it, and the buttons are over it.
            if (pic.closest('.rp-rope')) continue;
            if (inter(r, cr) > 0.12 * area(cr)) res.push(`picture ${name(pic.parentElement)} overlaps ${name(c)}`);
          }
        }
      }
      return [...new Set(res)];
    };
