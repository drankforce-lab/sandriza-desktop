'use strict';
/* ══ LE CADRE VENDEUR DU VÊTEMENT PLIÉ (2026-12-28, sa demande : « plié et dans un cadre vendeur en respectant les couleurs du
   vêtement, un genre de petit montage ») ══ Envoyé tel quel à la page d'images (images.executer) : aucun service, aucun coût — changer
   de cadre refait le montage sur la même pièce pliée. La pièce n'est JAMAIS retouchée : elle est seulement posée. Les pastilles et le
   cadre teinté viennent de SES pixels. o : { cadre: clair | teinte | sombre | lin | bois | terre | rose | caramel, pastilles, fibre (image ou '') }. */
const CADRE_VENDEUR = async (decoupe, o) => {
  try {
    const charger = (d) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('illisible')); i.src = d; });
    const im = await charger(decoupe), L = 1500, H = 2000;
    // la pièce sans ses marges, et ses couleurs
    const e = Math.min(1, 500 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * e)), h = Math.max(1, Math.round(im.naturalHeight * e));
    const p = document.createElement('canvas'); p.width = w; p.height = h;
    const pg = p.getContext('2d', { willReadFrequently: true }); pg.drawImage(im, 0, 0, w, h);
    const d = pg.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1, opaques = 0; const B = {};
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (d[i + 3] < 40) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (d[i + 3] < 250) continue;
      opaques++; const c = (d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4), b = B[c] || (B[c] = [0, 0, 0, 0]);
      b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++;
    }
    if (x1 < 0 || opaques < 400) return { motif: 'decoupe_vide' };
    if (opaques > w * h * 0.97) return { motif: 'fond_present' };   // pas détourée : le cadre montrerait un rectangle blanc
    const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }, f = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116);
    const lab = (c) => { const R = lin(c[0]), G = lin(c[1]), U = lin(c[2]), x = f((R * 0.4124 + G * 0.3576 + U * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + U * 0.0722), z = f((R * 0.0193 + G * 0.1192 + U * 0.9505) / 1.08883);
      return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
    // l'ombre d'une couleur est la même couleur : la luminosité pèse moins que la teinte
    const ecart = (a, b) => Math.hypot(0.5 * (a[0] - b[0]), a[1] - b[1], a[2] - b[2]);
    const G = Object.keys(B).map((k) => { const b = B[k], rgb = [b[0] / b[3], b[1] / b[3], b[2] / b[3]]; return { rgb, l: lab(rgb), n: b[3] }; }).sort((a, b) => b.n - a.n);
    const C = [];
    G.forEach((g) => { let m = null, dm = 17; C.forEach((c) => { const v = ecart(c.l, g.l); if (v < dm) { dm = v; m = c; } }); if (m) { m.n += g.n; } else C.push({ rgb: g.rgb, l: g.l, n: g.n }); });
    const coul = C.filter((c) => c.n > opaques * 0.07).sort((a, b) => b.n - a.n).slice(0, 4);
    if (!coul.length) coul.push(C.sort((a, b) => b.n - a.n)[0]);
    const css = (c) => 'rgb(' + c.map((v) => Math.round(v)).join(',') + ')', mel = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
    const P = coul[0].rgb, blanc = [255, 255, 255], claire = coul.reduce((s, c) => s + c.l[0] * c.n, 0) / coul.reduce((s, c) => s + c.n, 0) > 86;
    const T = { clair: { fond: [244, 239, 231], pan: claire ? [226, 218, 206] : [255, 255, 255], filet: [196, 180, 152] },
      teinte: { fond: mel(P, blanc, claire ? 0.1 : 0.62), pan: claire ? mel(P, [120, 104, 84], 0.2) : mel(P, blanc, 0.92), filet: mel(P, blanc, claire ? 0.75 : 0.12) },
      sombre: { fond: [34, 31, 28], pan: claire ? [205, 196, 182] : [246, 241, 233], filet: [190, 156, 104] },
      /* (2026-12-28, sa demande : « des fonds plus chaleureux ») deux tons par fond : celui qui se détache le mieux du vêtement */
      lin: { fond: [214, 196, 170], tons: [[238, 226, 206], [203, 182, 152]], filet: [168, 138, 98], tex: 'lin' },
      bois: { fond: [92, 60, 38], tons: [[201, 158, 112], [128, 86, 54]], filet: [226, 190, 142], tex: 'bois' },
      terre: { fond: [176, 98, 68], tons: [[241, 215, 194], [203, 134, 102]], filet: [214, 160, 124], tex: 'enduit' },
      rose: { fond: [214, 170, 156], tons: [[249, 233, 225], [226, 190, 178]], filet: [188, 134, 118], tex: 'enduit' },
      caramel: { fond: [120, 78, 46], tons: [[240, 220, 190], [196, 148, 98]], filet: [212, 170, 116], tex: 'lin' } }[o && o.cadre] || null;
    if (!T) return { motif: 'cadre_inconnu' };
    // le ton clair par défaut ; l'autre seulement si le vêtement s'y confondrait (chaque couleur de la pièce compte)
    if (T.tons) { const loin = (t) => coul.reduce((s, c) => s + c.n * Math.min(40, Math.hypot(lab(t)[0] - c.l[0], lab(t)[1] - c.l[1], lab(t)[2] - c.l[2])), 0) / coul.reduce((s, c) => s + c.n, 0);
      T.pan = loin(T.tons[0]) >= 22 || loin(T.tons[0]) >= loin(T.tons[1]) ? T.tons[0] : T.tons[1]; }
    const c = document.createElement('canvas'); c.width = L; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.fillStyle = css(T.fond); g.fillRect(0, 0, L, H);
    g.strokeStyle = css(T.filet); g.lineWidth = 3; g.strokeRect(46, 46, L - 92, H - 92);
    const px = 96, py = 96, pl = L - 192, ph = H - 192;
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 34; g.shadowOffsetY = 12; g.fillStyle = css(T.pan); g.fillRect(px, py, pl, ph); g.restore();
    // la matière du fond, dessinée ici (tirage fixe : le même cadre redonne la même image)
    if (T.tex) {
      let gr = 7; const al = () => { gr = (gr * 16807) % 2147483647; return gr / 2147483647; };
      const trait = (clair, a) => (clair ? 'rgba(255,248,236,' : 'rgba(64,36,16,') + a.toFixed(3) + ')';
      g.save(); g.beginPath(); g.rect(px, py, pl, ph); g.clip();
      if (T.tex === 'lin') {
        for (let y = py; y < py + ph; y += 3) { g.fillStyle = trait(al() > 0.5, 0.03 + al() * 0.07); g.fillRect(px, y, pl, 1 + al() * 1.4); }
        for (let x = px; x < px + pl; x += 3) { g.fillStyle = trait(al() > 0.5, 0.03 + al() * 0.07); g.fillRect(x, py, 1 + al() * 1.4, ph); }
        for (let i = 0; i < 240; i++) { g.fillStyle = trait(al() > 0.4, 0.10); const l = 30 + al() * 130, x = px + al() * pl, y = py + al() * ph; if (al() > 0.5) g.fillRect(x, y, l, 2); else g.fillRect(x, y, 2, l); }
      } else if (T.tex === 'bois') {
        const nb = 6, lp = pl / nb;
        for (let i = 0; i < nb; i++) {
          const xp = px + i * lp; g.save(); g.beginPath(); g.rect(xp, py, lp, ph); g.clip();
          g.fillStyle = trait(al() > 0.5, 0.03 + al() * 0.09); g.fillRect(xp, py, lp, ph);
          const f1 = 0.0012 + al() * 0.0016, d1 = al() * 7, amp = 7 + al() * 12;
          for (let q = 0; q < 58; q++) {
            const xq = xp + (q + al() * 0.8) * lp / 58; g.strokeStyle = trait(al() > 0.72, 0.05 + al() * 0.13); g.lineWidth = 0.7 + al() * 2; g.beginPath();
            for (let y = 0; y <= ph; y += 24) { const xx = xq + amp * Math.sin(y * f1 * 3 + d1) + 0.4 * amp * Math.sin(y * f1 * 8 + d1 * 2); if (y) g.lineTo(xx, py + y); else g.moveTo(xx, py); }
            g.stroke();
          }
          g.restore();
          if (i) { g.fillStyle = 'rgba(40,20,8,.42)'; g.fillRect(xp - 1.5, py, 3, ph); g.fillStyle = 'rgba(255,240,215,.16)'; g.fillRect(xp + 1.5, py, 2, ph); }
        }
      } else {
        for (let i = 0; i < 90; i++) { const x = px + al() * pl, y = py + al() * ph, R = 260 + al() * 380, t = g.createRadialGradient(x, y, 0, x, y, R), k0 = al() > 0.35 ? 'rgba(255,246,232,' : 'rgba(214,140,96,'; t.addColorStop(0, k0 + '.05)'); t.addColorStop(1, k0 + '0)'); g.fillStyle = t; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
      }
      // une lumière de fin de journée, venue d'en haut à gauche
      const s = g.createLinearGradient(px, py, px + pl, py + ph); s.addColorStop(0, 'rgba(255,226,176,.30)'); s.addColorStop(0.5, 'rgba(255,226,176,0)'); s.addColorStop(1, 'rgba(120,62,24,.13)');
      g.fillStyle = s; g.fillRect(px, py, pl, ph); g.restore();
    }
    const r = g.createRadialGradient(L / 2, H * 0.44, 200, L / 2, H * 0.44, 1200); const lu = T.tex ? ['rgba(255,238,210,.14)', 'rgba(255,238,210,0)', 'rgba(110,58,22,.08)'] : ['rgba(255,255,255,.34)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.07)'];
    r.addColorStop(0, lu[0]); r.addColorStop(0.55, lu[1]); r.addColorStop(1, lu[2]);
    g.fillStyle = r; g.fillRect(px, py, pl, ph);
    g.strokeStyle = css(T.filet); g.lineWidth = 1.5; g.strokeRect(px + 26, py + 26, pl - 52, ph - 52);
    // la pièce : au centre de ce qui reste au-dessus de la rangée du bas
    const past = !!(o && o.pastilles), fib = o && o.fibre ? await charger(o.fibre).catch(() => null) : null, bas = fib ? 390 : (past ? 210 : 0);
    const zy = py + 80, zh = ph - 160 - bas, zl = pl - 170, sx = x0 / e, sy = y0 / e, sl = (x1 - x0 + 1) / e, sh = (y1 - y0 + 1) / e;
    const k = Math.min(zl / sl, zh / sh, 2.2), dl = sl * k, dh = sh * k, dx = (L - dl) / 2, dy = zy + (zh - dh) / 2;
    g.save(); g.shadowColor = 'rgba(30,22,14,.30)'; g.shadowBlur = 46; g.shadowOffsetY = 26; g.drawImage(im, sx, sy, sl, sh, dx, dy, dl, dh); g.restore();
    g.save(); g.shadowColor = 'rgba(30,22,14,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.drawImage(im, sx, sy, sl, sh, dx, dy, dl, dh); g.restore();
    g.drawImage(im, sx, sy, sl, sh, dx, dy, dl, dh);
    const rond = (x, y, R, peindre) => { g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 16; g.shadowOffsetY = 6; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, R + 9, 0, 7); g.fill(); g.restore();
      g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); peindre(); g.restore();
      g.strokeStyle = css(T.filet); g.lineWidth = 2; g.beginPath(); g.arc(x, y, R + 9, 0, 7); g.stroke(); };
    const n = past ? coul.length : 0, R = 40, pas = 116, RF = 145, large = (fib ? 2 * RF + 18 : 0) + (n ? (n - 1) * pas + 2 * R + 18 : 0) + (fib && n ? 70 : 0);
    let x = (L - large) / 2; const cy = py + ph - 80 - (fib ? RF + 22 : R + 40);
    if (fib) { const s = Math.min(fib.naturalWidth, fib.naturalHeight); rond(x + RF + 9, cy, RF, () => g.drawImage(fib, (fib.naturalWidth - s) / 2, (fib.naturalHeight - s) / 2, s, s, x + 9, cy - RF, 2 * RF, 2 * RF)); x += 2 * RF + 18 + 70; }
    for (let i = 0; i < n; i++) rond(x + R + 9 + i * pas, cy, R, () => { g.fillStyle = css(coul[i].rgb); g.fillRect(0, 0, L, H); });
    return { image: c.toDataURL('image/jpeg', 0.93), largeur: L, hauteur: H, couleurs: coul.map((q) => q.rgb.map((v) => Math.round(v))) };
  } catch (er) { return { motif: 'photo_illisible', detail: String((er && er.message) || er) }; }
};
module.exports = { CADRE_VENDEUR };
