/* Mon Ndop : la page. Le tissu lui-même est calculé et dessiné par ndop.js. */
(function () {
  'use strict';
  const toile = document.getElementById('toile'), ctx = toile.getContext('2d');
  const champ = document.getElementById('prenom'), legende = document.getElementById('legende'), etat = document.getElementById('etat');
  const boutons = { danser: document.getElementById('danser'), porter: document.getElementById('porter'), telecharger: document.getElementById('telecharger') };

  // ?capture : la vidéo de présentation pilote la page image par image (horloge imposée, pas de micro)
  const capture = new URLSearchParams(location.search).has('capture');
  let horloge = 0;
  const maintenant = () => (capture ? horloge : performance.now() / 1000);

  let plan = null, debut = 0;            // le tissu en cours et l'instant où son tissage a commencé
  let vue = 'tissu', debutPorter = 0;    // « tissu » ou « porter » (sur un sac et en fond d'écran)
  let danse = null;                      // null, ou { source: 'micro' | 'rythme', debut }
  let sale = true;                       // faut-il redessiner ?
  let bpm = 103, origineRythme = 0;      // le rythme intégré quand il n'y a pas de micro

  /* ---------- taille de la toile ---------- */
  function ajusterToile() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    const l = Math.round(toile.clientWidth * ratio), h = Math.round(l * 4 / 3);
    if (toile.width === l && toile.height === h) return;
    toile.width = l; toile.height = h;
    if (plan) plan = Ndop.composer(plan.prenom, l, h);   // même prénom = même tissu, juste redessiné à la bonne taille
    cache.clear();
    sale = true;
  }

  /* ---------- tisser ---------- */
  document.getElementById('formulaire').addEventListener('submit', e => {
    e.preventDefault();
    const prenom = champ.value.trim();
    if (!prenom) { champ.focus(); return; }
    plan = Ndop.composer(prenom, toile.width, toile.height);
    debut = maintenant();
    vue = 'tissu'; cache.clear();
    boutons.porter.textContent = 'Le porter';
    Object.values(boutons).forEach(b => (b.disabled = false));
    const motifs = [...new Set(plan.cellules.map(c => c.motif.nom))];
    legende.textContent = `Le ndop de ${prenom} : ${motifs.slice(0, 4).join(', ')}${motifs.length > 4 ? '…' : '.'}`;
    sale = true;
  });

  /* ---------- faire danser ---------- */
  let analyseur = null, donnees = null, moyenne = .2, niveauMicro = 0;
  boutons.danser.addEventListener('click', async () => {
    if (danse) { arreterDanse(); return; }
    let source = 'rythme';
    if (!capture && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
        const audio = new (window.AudioContext || window.webkitAudioContext)();
        analyseur = audio.createAnalyser(); analyseur.fftSize = 512;
        audio.createMediaStreamSource(flux).connect(analyseur);
        donnees = new Uint8Array(analyseur.frequencyBinCount);
        source = 'micro';
      } catch (err) { /* micro refusé ou absent : on garde le rythme intégré */ }
    }
    danse = { source, debut: capture ? origineRythme : maintenant() };
    boutons.danser.textContent = 'Arrêter'; boutons.danser.classList.add('actif');
    etat.textContent = source === 'micro'
      ? 'Le micro écoute : mets de la musique près de ton téléphone !'
      : `Ton ndop danse sur un rythme à ${bpm} BPM.`;
    sale = true;
  });
  function arreterDanse() {
    danse = null;
    boutons.danser.textContent = 'Fais-le danser'; boutons.danser.classList.remove('actif');
    etat.textContent = ''; sale = true;
  }
  // un nombre entre 0 et 1 : la force du temps fort de la musique à cet instant
  function niveauDanse(t) {
    if (!danse) return 0;
    if (danse.source === 'micro') {
      analyseur.getByteFrequencyData(donnees);
      const graves = (donnees[1] + donnees[2] + donnees[3]) / 3 / 255;   // sous 300 Hz : la basse et la grosse caisse
      moyenne = moyenne * .98 + graves * .02;
      const pic = Math.max(0, (graves - moyenne) / Math.max(.05, 1 - moyenne));
      niveauMicro = Math.max(Math.min(1, pic * 2.2), niveauMicro * .86);
      return niveauMicro;
    }
    const temps = 60 / bpm, ecoule = t - danse.debut;
    if (ecoule < 0) return 0;
    const fort = Math.floor(ecoule / temps) % 2 === 0 ? 1 : .7;
    return fort * Math.exp(-(ecoule % temps) / .16);
  }

  /* ---------- porter son ndop ---------- */
  boutons.porter.addEventListener('click', () => {
    if (!plan) return;
    vue = vue === 'tissu' ? 'porter' : 'tissu';
    debutPorter = maintenant();
    boutons.porter.textContent = vue === 'porter' ? 'Le tissu' : 'Le porter';
    legende.textContent = vue === 'porter' ? `Le ndop de ${plan.prenom}, en fond d'écran et sur un sac.` : `Le ndop de ${plan.prenom}.`;
    sale = true;
  });

  // les tissus déjà peints, pour ne pas les recalculer à chaque image
  const cache = new Map();
  function tissuPeint(largeur, hauteur) {
    const cle = `${plan.prenom}|${largeur}x${hauteur}`;
    if (!cache.has(cle)) {
      const c = document.createElement('canvas'); c.width = largeur; c.height = hauteur;
      Ndop.peindre(c.getContext('2d'), Ndop.composer(plan.prenom, largeur, hauteur));
      cache.set(cle, c);
    }
    return cache.get(cle);
  }

  const sortie = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  function arrondi(x, y, l, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, l, h, r) : ctx.rect(x, y, l, h); }

  function dessinerPorter(t) {
    const L = toile.width, H = toile.height, k = sortie((t - debutPorter) / .55), k2 = sortie((t - debutPorter - .15) / .55);
    ctx.fillStyle = '#F3ECDF'; ctx.fillRect(0, 0, L, H);
    // le sac
    ctx.save();
    ctx.translate(L * .34, H * .62 + (1 - k) * H * .5); ctx.rotate(-.05);
    const sl = L * .58, sh = L * .66;
    ctx.fillStyle = 'rgba(26,42,94,.13)'; ctx.beginPath(); ctx.ellipse(0, sh * .53, sl * .52, sl * .06, 0, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = '#CDBFA3'; ctx.lineWidth = L * .028; ctx.lineCap = 'round';
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * sl * .28, -sh / 2); ctx.bezierCurveTo(s * sl * .28, -sh * 1.02, s * sl * .05, -sh * 1.02, s * sl * .05, -sh / 2); ctx.stroke(); });
    ctx.fillStyle = '#E8DEC9'; ctx.fillRect(-sl / 2, -sh / 2, sl, sh);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(tissuPeint(Math.round(sl * .78), Math.round(sh * .74)), -sl * .39, -sh * .37);
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(120,100,70,.35)'; ctx.lineWidth = L * .004; ctx.setLineDash([L * .012, L * .008]);
    ctx.strokeRect(-sl / 2 + L * .012, -sh / 2 + L * .012, sl - L * .024, sh - L * .024);
    ctx.restore();
    // le téléphone
    ctx.save();
    ctx.translate(L * .74, H * .42 + (1 - k2) * H * .6); ctx.rotate(.06);
    const pl = L * .38, ph = pl * 2.05;
    ctx.fillStyle = 'rgba(26,42,94,.16)'; arrondi(-pl / 2 + L * .015, -ph / 2 + L * .02, pl, ph, pl * .14); ctx.fill();
    ctx.fillStyle = '#121318'; arrondi(-pl / 2, -ph / 2, pl, ph, pl * .14); ctx.fill();
    const m = pl * .045;
    ctx.save(); arrondi(-pl / 2 + m, -ph / 2 + m, pl - 2 * m, ph - 2 * m, pl * .1); ctx.clip();
    ctx.drawImage(tissuPeint(Math.round(pl - 2 * m), Math.round(ph - 2 * m)), -pl / 2 + m, -ph / 2 + m);
    const voile = ctx.createLinearGradient(0, -ph / 2, 0, -ph * .1);      // assombrit le haut pour lire l'heure
    voile.addColorStop(0, 'rgba(10,16,40,.85)'); voile.addColorStop(1, 'rgba(10,16,40,0)');
    ctx.fillStyle = voile; ctx.fillRect(-pl / 2, -ph / 2, pl, ph * .4);
    ctx.fillStyle = '#F4F0E6'; ctx.textAlign = 'center';
    ctx.font = `600 ${pl * .2}px Poppins, sans-serif`; ctx.fillText('10:30', 0, -ph * .26);
    ctx.font = `400 ${pl * .065}px Poppins, sans-serif`; ctx.fillText('lundi 4 janvier', 0, -ph * .2);
    ctx.restore();
    ctx.fillStyle = '#121318'; arrondi(-pl * .12, -ph / 2 + m * 1.6, pl * .24, m * .9, m * .45); ctx.fill();
    ctx.restore();
  }

  function dessinerVide() {
    const L = toile.width, H = toile.height;
    ctx.fillStyle = '#1A2A5E'; ctx.fillRect(0, 0, L, H);
    // les fils de chaîne du métier à tisser, en attendant le prénom
    ctx.strokeStyle = 'rgba(244,240,230,.12)'; ctx.lineWidth = Math.max(1, L * .003);
    for (let x = L * .04; x < L; x += L * .04) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    ctx.fillStyle = 'rgba(244,240,230,.55)'; ctx.textAlign = 'center';
    ctx.font = `400 ${L * .075}px "DM Serif Display", Georgia, serif`;
    ctx.fillText('Ton prénom,', L / 2, H * .47);
    ctx.fillText('ton tissu.', L / 2, H * .47 + L * .09);
  }

  function dessiner(t) {
    if (vue === 'porter' && plan) { dessinerPorter(t); return; }
    if (!plan) { dessinerVide(); return; }
    ctx.clearRect(0, 0, toile.width, toile.height);
    Ndop.peindre(ctx, plan, t - debut, niveauDanse(t));
  }

  /* ---------- télécharger en fond d'écran ---------- */
  boutons.telecharger.addEventListener('click', () => {
    if (!plan) return;
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    Ndop.peindre(c.getContext('2d'), Ndop.composer(plan.prenom, 1080, 1920));
    const lien = document.createElement('a');
    lien.download = `ndop-${plan.prenom.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}.png`;
    lien.href = c.toDataURL('image/png');
    lien.click();
    etat.textContent = 'Fond d\'écran téléchargé (1080 × 1920).';
  });

  /* ---------- la boucle ---------- */
  window.addEventListener('resize', ajusterToile);
  ajusterToile();
  if (capture) {
    document.documentElement.classList.add('capture');
    window.app = {
      dessiner(t) { horloge = t; ajusterToile(); dessiner(t); },
      taper(texte) { champ.value = texte; },
      // appuie sur un bouton ; renvoie son centre pour que la vidéo y dessine le doigt
      appuyer(id) {
        const el = document.getElementById(id), r = el.getBoundingClientRect();
        el.classList.add('appuye'); el.focus(); el.click();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      },
      relacher(id) { document.getElementById(id).classList.remove('appuye'); },
      // la vidéo cale la danse sur sa musique : tempo et instant d'un temps fort
      cases() { return plan ? plan.cellules.length : 0; },
      regler(o) { if (o.bpm) bpm = o.bpm; if (o.origine !== undefined) origineRythme = o.origine; },
    };
  } else {
    const boucle = () => {
      const t = maintenant();
      const anime = danse || (plan && t - debut < Ndop.dureeTissage(plan) + .1) || (vue === 'porter' && t - debutPorter < .8);
      if (anime || sale) { dessiner(t); sale = false; }
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
  }
})();
