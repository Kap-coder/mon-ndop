/* Mon Ndop : le moteur qui transforme un prénom en tissu ndop.

   Le ndop est un tissu royal du Cameroun : des motifs blancs sur un fond teint à l'indigo,
   rangés dans une grille. Ici, le code refait ce travail :
     1. le prénom devient un nombre (la « graine ») ;
     2. ce nombre règle un générateur de hasard : même prénom = même hasard = même tissu ;
     3. pour chaque case de la grille, le hasard choisit un motif et une rotation ;
     4. on dessine les motifs en blanc sur l'indigo.

   Ce fichier ne touche pas à la page : il expose window.Ndop, utilisé par app.js
   (et par la vidéo de présentation du hackathon, qui dessine avec exactement le même code). */
(function () {
  'use strict';

  /* ---------- 1. le prénom devient un nombre ---------- */
  // Hachage FNV-1a : chaque lettre mélange le nombre. « Malika » et « malika » donnent le même.
  function nombre(prenom) {
    const texte = (prenom || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let h = 2166136261;
    for (const lettre of texte) {
      h ^= lettre.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* ---------- 2. un hasard qui dépend de ce nombre ---------- */
  // Générateur « mulberry32 » : il renvoie une suite de nombres entre 0 et 1,
  // toujours la même pour une même graine.
  function generateur(graine) {
    return function hasard() {
      graine = (graine + 0x6D2B79F5) | 0;
      let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function choisir(liste, hasard) {
    return liste[Math.floor(hasard() * liste.length)];
  }

  /* ---------- 3. les motifs ---------- */
  // Chaque motif se dessine dans un carré de -1 à 1, centré sur la case.
  // « c » contient la couleur du motif (c.motif) et celle du fond (c.fond).
  function trait(ctx, points, epaisseur) {
    ctx.lineWidth = epaisseur;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  function rond(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); }
  function ovale(ctx, x, y, rx, ry, angle = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI); ctx.fill(); }
  // pointillés : la marque des coutures qui protègent le blanc pendant la teinture
  function pointilles(ctx, dessinerChemin, ecart = .15, epaisseur = .07) {
    ctx.save();
    ctx.setLineDash([.001, ecart]);
    ctx.lineWidth = epaisseur;
    ctx.beginPath(); dessinerChemin(); ctx.stroke();
    ctx.restore();
  }
  const deuxCotes = dessin => { dessin(1); dessin(-1); };

  const MOTIFS = [
    { nom: 'araignée', dessin(ctx) {
      ovale(ctx, 0, .14, .2, .26); rond(ctx, 0, -.24, .13);
      deuxCotes(s => {
        trait(ctx, [[.1 * s, -.1], [.45 * s, -.55], [.8 * s, -.4]], .08);
        trait(ctx, [[.14 * s, .02], [.62 * s, -.16], [.92 * s, .04]], .08);
        trait(ctx, [[.14 * s, .16], [.6 * s, .32], [.84 * s, .58]], .08);
        trait(ctx, [[.1 * s, .3], [.38 * s, .66], [.56 * s, .92]], .08);
      });
    } },
    { nom: 'lézard', dessin(ctx, c) {
      ovale(ctx, 0, -.7, .13, .19);
      ovale(ctx, 0, -.1, .16, .42);
      trait(ctx, [[0, .3], [-.06, .55], [.08, .78], [.3, .8], [.38, .62]], .1);
      deuxCotes(s => {
        trait(ctx, [[.1 * s, -.32], [.42 * s, -.36], [.5 * s, -.62]], .08);
        trait(ctx, [[.1 * s, .14], [.42 * s, .2], [.52 * s, .46]], .08);
        [[.5, -.62], [.52, .46]].forEach(([x, y]) => [-.5, 0, .5].forEach(a =>
          trait(ctx, [[x * s, y], [x * s + Math.sin(a) * .12 * s, y - Math.cos(a) * .12 * Math.sign(y + .1)]], .05)));
      });
      ctx.fillStyle = c.fond; rond(ctx, -.05, -.74, .025); rond(ctx, .05, -.74, .025); ctx.fillStyle = c.motif;
    } },
    { nom: 'grenouille', dessin(ctx, c) {
      ovale(ctx, 0, .1, .34, .42); ovale(ctx, 0, -.42, .26, .2);
      deuxCotes(s => {
        trait(ctx, [[.26 * s, -.16], [.58 * s, -.3], [.66 * s, -.62]], .09);
        trait(ctx, [[.26 * s, .34], [.74 * s, .18], [.56 * s, .64], [.86 * s, .86]], .09);
      });
      ctx.fillStyle = c.fond; rond(ctx, -.12, -.46, .05); rond(ctx, .12, -.46, .05);
      pointilles(ctx, () => { ctx.moveTo(0, -.12); ctx.lineTo(0, .4); }, .13, .06);
      ctx.fillStyle = c.motif;
    } },
    { nom: 'lune', dessin(ctx, c) {
      ctx.lineWidth = .08; ctx.beginPath(); ctx.arc(0, 0, .74, 0, 2 * Math.PI); ctx.stroke();
      rond(ctx, 0, 0, .5);
      ctx.fillStyle = c.fond; rond(ctx, .2, -.12, .42); ctx.fillStyle = c.motif;
      pointilles(ctx, () => ctx.arc(0, 0, .92, 0, 2 * Math.PI));
    } },
    { nom: 'soleil', dessin(ctx) {
      rond(ctx, 0, 0, .28);
      ctx.lineWidth = .07; ctx.beginPath(); ctx.arc(0, 0, .42, 0, 2 * Math.PI); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - .1) * .55, Math.sin(a - .1) * .55);
        ctx.lineTo(Math.cos(a) * .95, Math.sin(a) * .95);
        ctx.lineTo(Math.cos(a + .1) * .55, Math.sin(a + .1) * .55);
        ctx.fill();
      }
    } },
    { nom: 'double gong', dessin(ctx, c) {
      deuxCotes(s => {
        ctx.beginPath();
        ctx.moveTo(.16 * s, -.18); ctx.lineTo(.46 * s, -.18);
        ctx.quadraticCurveTo(.6 * s, .3, .66 * s, .62);
        ctx.quadraticCurveTo(.31 * s, .78, -.04 * s + .0, .62);
        ctx.quadraticCurveTo(.06 * s, .3, .16 * s, -.18);
        ctx.fill();
      });
      ctx.lineWidth = .1; ctx.beginPath(); ctx.moveTo(-.31, -.18); ctx.bezierCurveTo(-.31, -.9, .31, -.9, .31, -.18); ctx.stroke();
      ctx.strokeStyle = c.fond;
      deuxCotes(s => pointilles(ctx, () => { ctx.moveTo(.18 * s, .2); ctx.lineTo(.5 * s, .2); ctx.moveTo(.14 * s, .44); ctx.lineTo(.56 * s, .44); }, .11, .06));
      ctx.strokeStyle = c.motif;
    } },
    { nom: 'losanges', dessin(ctx) {
      const losange = r => { ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath(); };
      pointilles(ctx, () => losange(.94));
      ctx.lineWidth = .09;
      [.68, .42].forEach(r => { ctx.beginPath(); losange(r); ctx.stroke(); });
      rond(ctx, 0, 0, .12);
    } },
    { nom: 'croisée', dessin(ctx) {
      trait(ctx, [[-.86, -.86], [.86, .86]], .1);
      trait(ctx, [[.86, -.86], [-.86, .86]], .1);
      [[0, -.56], [.56, 0], [0, .56], [-.56, 0]].forEach(([x, y]) => rond(ctx, x, y, .15));
      ctx.lineWidth = .07; ctx.beginPath(); ctx.arc(0, 0, .22, 0, 2 * Math.PI); ctx.stroke();
    } },
    { nom: 'points', dessin(ctx) {
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const decale = (j % 2) * .2;
        if (Math.abs(i * .4 + decale) <= .85) rond(ctx, i * .4 + decale, j * .4, Math.abs(i) + Math.abs(j) === 0 ? .14 : .07);
      }
    } },
    { nom: 'zigzag', dessin(ctx) {
      [-.55, 0, .55].forEach((y, k) => {
        const pts = [];
        for (let i = 0; i <= 8; i++) pts.push([-.9 + i * .225, y + (i % 2 ? -.17 : .17) * (k === 1 ? -1 : 1)]);
        trait(ctx, pts, .09);
      });
    } },
    { nom: 'cauris', dessin(ctx, c) {
      [[0, -.52, 0], [.52, 0, Math.PI / 2], [0, .52, 0], [-.52, 0, Math.PI / 2]].forEach(([x, y, a]) => {
        ctx.fillStyle = c.motif; ovale(ctx, x, y, .17, .3, a);
        ctx.strokeStyle = c.fond; ctx.lineWidth = .05;
        const dx = Math.sin(a) * .18, dy = Math.cos(a) * .18;
        ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); ctx.stroke();
      });
      ctx.strokeStyle = c.motif; ctx.fillStyle = c.motif;
      rond(ctx, 0, 0, .1);
    } },
  ];

  /* ---------- 4. la grille ---------- */
  function grille(colonnes, rangees, x0, y0, taille) {
    const cellules = [];
    for (let rang = 0; rang < rangees; rang++)
      for (let col = 0; col < colonnes; col++)
        cellules.push({ col, rang, i: cellules.length, x: x0 + col * taille, y: y0 + rang * taille, taille });
    return cellules;
  }

  const INDIGOS = ['#16234F', '#1A2A5E', '#14204A', '#1C2C63'];
  const BLANC = '#F4F0E6';

  /* ---------- le tissu complet ---------- */
  // Compose le tissu d'un prénom pour une toile de largeur x hauteur pixels.
  function composer(prenom, largeur, hauteur) {
    const graine = nombre(prenom);
    const hasard = generateur(graine);
    const colonnes = choisir([3, 4, 4], hasard);
    const bord = largeur * .075;
    const taille = (largeur - 2 * bord) / colonnes;
    const rangees = Math.max(1, Math.floor((hauteur - 2 * bord) / taille));
    const cellules = grille(colonnes, rangees, bord, (hauteur - rangees * taille) / 2, taille);

    for (const cellule of cellules) {
      // le tissu est symétrique : la moitié droite reprend la gauche, en miroir
      const jumelle = cellule.col >= Math.ceil(colonnes / 2) ? cellules[cellule.i - cellule.col + (colonnes - 1 - cellule.col)] : null;
      if (jumelle) {
        cellule.motif = jumelle.motif; cellule.rotation = jumelle.rotation; cellule.miroir = true;
      } else {
        cellule.motif = choisir(MOTIFS, hasard);
        cellule.rotation = choisir([0, 90, 180, 270], hasard);
      }
      cellule.penche = (hasard() - .5) * 4;          // un peu de main : rien n'est parfaitement droit
    }
    return {
      prenom, graine, largeur, hauteur, colonnes, rangees, cellules, bord,
      fond: choisir(INDIGOS, hasard),
      bordure: choisir(['triangles', 'points', 'zigzag'], hasard),
      texture: texture(largeur, hauteur, generateur(graine ^ 0x5EED)),
    };
  }

  // la teinture n'est jamais unie : des nuages plus clairs et plus sombres
  function texture(largeur, hauteur, hasard) {
    if (typeof document === 'undefined') return null;
    const toile = document.createElement('canvas');
    toile.width = Math.ceil(largeur / 4); toile.height = Math.ceil(hauteur / 4);
    const c = toile.getContext('2d');
    for (let i = 0; i < 160; i++) {
      const x = hasard() * toile.width, y = hasard() * toile.height, r = (.05 + hasard() * .18) * toile.width;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const clair = hasard() < .5;
      g.addColorStop(0, clair ? 'rgba(120,150,230,.10)' : 'rgba(0,0,20,.16)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    return toile;
  }

  /* ---------- dessiner ---------- */
  const rebond = x => { if (x <= 0) return 0; if (x >= 1) return 1; const a = 1.70158, b = a + 1; return 1 + b * Math.pow(x - 1, 3) + a * Math.pow(x - 1, 2); };
  const borne = x => Math.min(1, Math.max(0, x));

  // dessine un motif dans sa case ; k = avancement du tissage (0 à 1), danse = 0 à 1
  function dessiner(ctx, cellule, couleurs, k = 1, danse = 0) {
    if (k <= 0) return;
    const { x, y, taille } = cellule;
    ctx.save();
    ctx.translate(x + taille / 2, y + taille / 2);
    // le cadre de la case
    ctx.globalAlpha = borne(k * 2);
    ctx.strokeStyle = couleurs.motif; ctx.fillStyle = couleurs.motif;
    ctx.lineWidth = taille * .018;
    ctx.strokeRect(-taille / 2 + taille * .035, -taille / 2 + taille * .035, taille * .93, taille * .93);
    pointillesCadre(ctx, taille);
    // le motif
    const pulsation = 1 + danse * (cellule.i % 2 ? .14 : .09);
    const echelle = taille * .36 * rebond(k) * pulsation;
    ctx.rotate(((cellule.rotation + cellule.penche) * (cellule.miroir ? -1 : 1) + (1 - k) * 40 + danse * (cellule.i % 2 ? 6 : -6)) * Math.PI / 180);
    ctx.scale(cellule.miroir ? -echelle : echelle, echelle);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(244,240,230,.55)'; ctx.shadowBlur = taille * .02;
    cellule.motif.dessin(ctx, couleurs);
    ctx.restore();
  }
  function pointillesCadre(ctx, taille) {
    ctx.save();
    ctx.setLineDash([.001, taille * .045]); ctx.lineCap = 'round'; ctx.lineWidth = taille * .022;
    const m = taille * .1;
    ctx.strokeRect(-taille / 2 + m, -taille / 2 + m, taille - 2 * m, taille - 2 * m);
    ctx.restore();
  }

  function dessinerBordure(ctx, plan, k) {
    if (!(k > 0)) return;
    k = Math.min(1, k);
    const { largeur, hauteur, bord } = plan;
    ctx.save();
    ctx.globalAlpha = borne(k);
    ctx.fillStyle = BLANC; ctx.strokeStyle = BLANC; ctx.lineCap = 'round';
    const haut = (plan.hauteur - plan.rangees * plan.cellules[0].taille) / 2;
    [[haut / 2, 1], [hauteur - haut / 2, -1]].forEach(([yc, sens]) => {
      const h = Math.min(haut, bord) * .55, n = Math.round(largeur / (h * 1.2)), pas = largeur / n;
      for (let i = 0; i < n * k; i++) {
        const x = i * pas;
        if (plan.bordure === 'triangles') {
          ctx.beginPath(); ctx.moveTo(x + pas * .1, yc + sens * h / 2); ctx.lineTo(x + pas / 2, yc - sens * h / 2); ctx.lineTo(x + pas * .9, yc + sens * h / 2); ctx.fill();
        } else if (plan.bordure === 'points') {
          ctx.beginPath(); ctx.arc(x + pas / 2, yc, h * .22, 0, 2 * Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(x, yc, h * .1, 0, 2 * Math.PI); ctx.fill();
        } else {
          ctx.lineWidth = h * .16; ctx.beginPath(); ctx.moveTo(x, yc + h * .3); ctx.lineTo(x + pas / 2, yc - h * .3); ctx.lineTo(x + pas, yc + h * .3); ctx.stroke();
        }
      }
    });
    // les lisières gauche et droite
    ctx.lineWidth = bord * .08;
    [bord * .45, largeur - bord * .45].forEach(x => { ctx.beginPath(); ctx.moveTo(x, haut); ctx.lineTo(x, haut + (hauteur - 2 * haut) * k); ctx.stroke(); });
    ctx.restore();
  }

  // Peint le tissu entier. temps = secondes depuis le début du tissage (Infinity = fini).
  function peindre(ctx, plan, temps = Infinity, danse = 0) {
    const { largeur, hauteur } = plan;
    ctx.save();
    ctx.fillStyle = plan.fond; ctx.fillRect(0, 0, largeur, hauteur);
    if (plan.texture) ctx.drawImage(plan.texture, 0, 0, largeur, hauteur);
    if (danse > 0) { ctx.fillStyle = `rgba(90,120,220,${danse * .12})`; ctx.fillRect(0, 0, largeur, hauteur); }
    const couleurs = { motif: BLANC, fond: plan.fond };
    for (const cellule of plan.cellules) {
      const k = (temps - cellule.i * DELAI) / DUREE_CASE;
      dessiner(ctx, cellule, couleurs, Math.min(1, k), danse);
    }
    dessinerBordure(ctx, plan, (temps - plan.cellules.length * DELAI) / .6);
    ctx.restore();
  }
  const DELAI = .07, DUREE_CASE = .4;
  // durée totale du tissage, en secondes
  const dureeTissage = plan => plan.cellules.length * DELAI + .6;

  window.Ndop = { nombre, generateur, choisir, grille, MOTIFS, BLANC, DELAI, composer, dessiner, peindre, dureeTissage };
})();
