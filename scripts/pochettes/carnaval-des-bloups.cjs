/**
 * Fabrique les trois pochettes à imprimer du « Carnaval des Bloups » (un PDF par âge).
 * Usage : node scripts/pochettes/carnaval-des-bloups.cjs   (nécessite Playwright, non inclus dans le projet)
 */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const root = path.join(__dirname, '../..')
const adv = JSON.parse(fs.readFileSync(path.join(root, 'src/content/adventures/carnaval-des-bloups.json'), 'utf8'))
const out = path.join(root, 'public/pochettes')

const css = `
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
body { font: 11.5pt/1.4 Inter, "Liberation Sans", Arial, sans-serif; color: #111 }
.page { width: 210mm; height: 296.5mm; padding: 12mm; position: relative; overflow: hidden; break-after: page; display: flex; flex-direction: column }
.page:last-child { break-after: auto }
h1 { font-size: 24pt; line-height: 1.15 } h2 { font-size: 14pt; margin: 5mm 0 2mm }
.sub { color: #444; margin: 1mm 0 5mm } .tip { font-size: 9.5pt; color: #444; margin-bottom: 3mm }
table { border-collapse: collapse; width: 100%; font-size: 10pt } th, td { text-align: left; vertical-align: top; padding: 1.7mm 2mm; border-bottom: .3mm solid #bbb } th { border-bottom-color: #111 }
td.n { white-space: nowrap }
ul { padding-left: 5mm } li { margin: 1mm 0 }
.grid { flex: 1; display: grid; min-height: 0 }
.card { border: .3mm dashed #888; padding: 5mm; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; overflow: hidden }
.big { font-size: 58pt; line-height: 1.1 } .w { font-size: 17pt; font-weight: 700; line-height: 1.2 } .s { font-size: 10.5pt; margin-top: 2mm; color: #333 }
.tag { font-size: 9pt; color: #555; margin-bottom: 2mm }
.line { border-bottom: .3mm solid #111; height: 9mm; width: 100% }
.lab { font-size: 9.5pt; align-self: flex-start; margin-top: 2.5mm; color: #333 }
.poster { align-items: center; justify-content: center; text-align: center; padding: 18mm }
.poster .t { font-weight: 800; line-height: 1.05 }
.letter { font-family: "Liberation Serif", Georgia, serif; font-size: 16pt; line-height: 1.55 }
.box { border: .5mm solid #111; padding: 9mm; }
`
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const page = (inner, cls = '') => `<section class="page ${cls}">${inner}</section>`
const grid = (cards, cols, rows) => {
  let h = ''
  for (let i = 0; i < cards.length; i += cols * rows)
    h += page(`<div class="grid" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${cards.slice(i, i + cols * rows).map((c) => `<div class="card">${c}</div>`).join('')}</div>`)
  return h
}
const poster = (t, size, sub = '') => page(`<div class="t" style="font-size:${size}pt">${t}</div>${sub ? `<div style="font-size:20pt;margin-top:12mm">${sub}</div>` : ''}`, 'poster')

// ---------- Pages communes ----------
function cover(title, role, rows, extras) {
  const tot = 1 + rows.reduce((n, r) => n + r[1] * r[2], 0)
  return page(`<h1>Le carnaval des Bloups</h1><p class="sub">Pochette ${title} · ${role}</p>
  <h2>À imprimer et à ranger</h2>
  <table><tr><th>Feuille</th><th>Exemplaires</th><th>À découper</th><th>À sortir pendant</th></tr>
  ${rows.map(([n, , ex, cut, when]) => `<tr><td><strong>${n}</strong></td><td>${ex}</td><td>${cut ? 'Oui' : 'Non'}</td><td>${when}</td></tr>`).join('')}</table>
  <h2>À ajouter si vous en avez</h2><ul>${extras.map((e) => `<li>${e}</li>`).join('')}</ul>
  <h2>Bon à savoir</h2><ul><li>En tout, ${tot} feuilles A4, imprimées sur une seule face, à 100 % (sans « ajuster à la page »).</li><li>Tout s'imprime en noir et blanc, sur du papier ordinaire. Un papier épais tient mieux pour les cartes.</li>
  <li>Prévu pour 12 enfants au maximum. Aucune feuille n'est indispensable : l'aventure se joue aussi sans.</li>
  <li>La Grande Roue se construit d'une aventure à l'autre : garder le morceau rempli dans une pochette à part.</li></ul>`)
}
function memo(prefix, title, spoiler) {
  let id = { p: 'p-rituel', m: 'm-rituel', g: 'g-appel' }[prefix]
  const rows = []
  while (id) {
    const s = adv.scenes[id]
    const a = s.activity && adv.activities[s.activity]
    const opts = (s.choices ?? []).map((c) => c.label)
    rows.push(`<tr><td class="n">${s.minutes + (a ? a.duration.recommended : 0)} min</td><td><strong>${esc(s.title)}</strong></td><td>${a ? `${esc(a.name)} : ${esc(a.summary)}` : opts.length ? `Choix : ${opts.map(esc).join(' / ')}` : 'À raconter'}</td></tr>`)
    const targets = [...new Set((s.choices ?? []).map((c) => c.to))]
    if (targets.length > 1 && adv.scenes[targets[0]].next) {
      s.choices.forEach((c) => {
        const t = adv.scenes[c.to], b = adv.activities[t.activity]
        rows.push(`<tr><td class="n">${t.minutes + b.duration.recommended} min</td><td>Si « ${esc(c.label)} »</td><td>${esc(b.name)} : ${esc(b.summary)}</td></tr>`)
      })
      id = adv.scenes[targets[0]].next
    } else id = s.next ?? targets[0]
  }
  return page(`<h1 style="font-size:19pt">Aide-mémoire de l'animateur</h1><p class="sub" style="margin-bottom:3mm">${title} · à garder sous la main si le téléphone lâche. Ne pas laisser aux enfants.</p>
  <table style="font-size:9.3pt"><tr><th>Durée</th><th>Étape</th><th>Ce qu'on fait</th></tr>${rows.join('')}</table><p class="tip" style="margin-top:3mm">${spoiler}</p>`)
}
const wheel = () => {
  const r = 178, cx = 93, cy = 184, x = r * Math.sin(Math.PI / 6), y = r * Math.cos(Math.PI / 6)
  return page(`<p class="tip"><strong>Morceau de la Grande Roue.</strong> Le groupe dessine dans le triangle arrondi. Découper sur le trait : les six morceaux posés pointe contre pointe formeront une roue de 36 cm.</p>
  <svg viewBox="0 0 186 188" style="width:186mm;height:188mm"><path d="M${cx} ${cy} L${cx - x} ${cy - y} A${r} ${r} 0 0 1 ${cx + x} ${cy - y} Z" fill="none" stroke="#111" stroke-width="1"/><path d="M${cx - 12.5} ${cy - 21.7} A25 25 0 0 1 ${cx + 12.5} ${cy - 21.7}" fill="none" stroke="#111" stroke-width=".6"/></svg>
  <div style="flex:1;border-top:.3mm dashed #888;padding-top:4mm"><strong>Notre message pour le prochain groupe</strong><div class="line"></div><div class="line"></div><div class="line"></div>
  <p class="tip" style="margin-top:3mm">Date : ____________ Groupe : ____________ Aventure : Le carnaval des Bloups</p></div>`)
}
const tie = () => page(`<p class="tip"><strong>La cravate de Monsieur Pareil.</strong> À découper et à fixer avec du ruban adhésif. L'animateur la porte chaque fois qu'il joue le gardien.</p>
  <svg viewBox="0 0 186 250" style="flex:1;min-height:0"><g fill="#d9d9d9" stroke="#111" stroke-width="1" stroke-linejoin="round"><path d="M70 8 L116 8 L108 40 L78 40 Z"/><path d="M78 40 L108 40 L130 205 L93 244 L56 205 Z"/></g><g stroke="#777" stroke-width="2.5"><path d="M74 70 L112 88 M70 100 L117 122 M66 130 L121 156 M62 160 L125 190"/></g></svg>`)
const badge = (l1, l2) => `<div class="tag">Carnaval de Bloup</div><div class="w">Bizarre et bienvenue</div><div class="lab">${l1}</div><div class="line"></div><div class="lab">${l2}</div><div class="line"></div>`
const rep = (n, s) => Array.from({ length: n }, () => s)

// ---------- Alphabet bloup ----------
const shapes = [
  '<circle cx="20" cy="20" r="15"/>', '<rect x="6" y="6" width="28" height="28"/>', '<path d="M20 4 L37 35 L3 35 Z"/>',
  '<path d="M20 2 L38 20 L20 38 L2 20 Z"/>', '<path d="M4 10 A16 16 0 0 0 36 10 Z"/>',
]
const mid = [20, 20, 26, 20, 16]
const glyph = (ch, mm) => {
  const n = ch.charCodeAt(0) - 65, s = Math.floor(n / 6), k = n % 6, y = mid[s]
  const mark = ['', `<circle cx="20" cy="${y}" r="3.4" fill="#111" stroke="none"/>`, `<path d="M13 ${y}H27"/>`, `<path d="M20 ${y - 6}V${y + 6}"/>`, `<path d="M14 ${y}H26M20 ${y - 6}V${y + 6}"/>`, ''][k]
  return `<svg viewBox="0 0 40 40" style="width:${mm}mm;height:${mm}mm"><g fill="${k === 5 ? '#111' : 'none'}" stroke="#111" stroke-width="2.4">${shapes[s]}</g><g stroke="#111" stroke-width="2.6" fill="none">${mark}</g></svg>`
}
const coded = (w, mm) => `<div style="display:flex;gap:${mm / 5}mm;justify-content:center">${[...w].map((c) => glyph(c, mm)).join('')}</div>`

// ---------- 3-5 ans ----------
const emo = [['😀', 'Content'], ['😢', 'Triste'], ['😡', 'En colère'], ['😨', 'Peur'], ['😴', 'Fatigué'], ['🤩', 'Tout excité']]
const walks = [['🦀', 'Le crabe'], ['🐸', 'La grenouille'], ['🐌', "L'escargot"], ['🤖', 'Le robot'], ['🐘', "L'éléphant"], ['🐧', 'Le pingouin'], ['🦋', 'Le papillon'], ['🦆', 'Le canard'], ['🐍', 'Le serpent'], ['👑', 'Le roi'], ['🍜', 'La nouille'], ['❓', 'Ma marche à moi']]
const puddle = page(`<p class="tip"><strong>Une flaque.</strong> À fixer au sol avec du ruban adhésif sur tous les bords. On saute par-dessus, jamais dessus.</p>
  <svg viewBox="0 0 186 250" style="flex:1;min-height:0"><path d="M40 70 C10 40 70 10 100 34 C140 5 190 50 160 90 C190 130 165 180 140 185 C130 235 60 245 50 200 C5 190 5 140 30 125 C12 105 20 85 40 70 Z" fill="none" stroke="#111" stroke-width="1.6"/><g fill="none" stroke="#777" stroke-width="1.2"><path d="M60 95 C80 80 105 85 120 95"/><path d="M75 150 C90 140 110 142 125 152"/></g></svg>`)
const petits = cover('3-5 ans', 'les amis de Bubulix', [
  ['Aide-mémoire', 1, '1', false, 'Toute la séance'],
  ['Cartes émotions (6)', 1, '1', true, "La météo des émotions, puis « Dire sans crier »"],
  ['Affiche « Marchez pareil »', 1, '1', false, "« Tous pareils ». À retourner au moment du carnaval"],
  ['Flaque', 1, '4', false, '« Les flaques de Boing »'],
  ['Cartes marches (12)', 1, '1', true, '« La marche de chacun », pour les enfants sans idée'],
  ['Cravate de Monsieur Pareil', 1, '1', true, "Dès « Stop ! ». Elle finit sur la tête pendant le défilé"],
  ['Badges du carnaval (8 par feuille)', 1, '2', true, 'Le grand défilé, à emporter à la maison'],
  ['Morceau de roue', 1, '1', false, '« Le morceau de roue »'],
], ['Un sifflet pour Monsieur Pareil', 'Des foulards ou des chapeaux pour le défilé', 'Du ruban adhésif, des feutres et des ciseaux'])
  + memo('p', '3-5 ans', "Le secret : Monsieur Pareil fait « hip-bloup » quand il est content. On s'est moqué de lui quand il était petit.")
  + grid(emo.map(([e, n]) => `<div style="font-size:100pt;line-height:1.15">${e}</div><div class="w">${n}</div>`), 2, 3)
  + poster('Ici, tout le monde marche pareil', 66, 'Signé : Monsieur Pareil')
  + puddle
  + grid(walks.map(([e, n]) => `<div class="big">${e}</div><div class="w">${n}</div>`), 3, 4)
  + tie()
  + grid(rep(8, badge('Je m’appelle', 'Ma marche, c’est')), 2, 4)
  + wheel()

// ---------- 6-7 ans ----------
const msgs = ["J'ai très faim !", 'Attention, danger !', 'Viens danser !', 'Il fait trop froid.', 'Chut, il dort.', "J'ai perdu ma chaussure.", 'Suis-moi.', 'Je suis coincé.', 'Il y a un monstre derrière toi.', "J'ai une bonne nouvelle !", 'Donne-moi la main.', "C'est mon anniversaire !"]
const creatures = [['3 pieds', '1 main'], ['5 pieds', '2 mains'], ['4 pieds', '4 mains'], ['2 pieds', '3 mains'], ['6 pieds', '0 main'], ['3 pieds', '3 coudes'], ['4 pieds', '1 genou'], ['Tout le groupe', 'une seule créature']]
const moyens = cover('6-7 ans', 'les agents secrets', [
  ['Aide-mémoire', 1, '1', false, 'Toute la séance'],
  ["Ordre de mission", 1, '1', false, "Juste avant « La mission ». Le mettre dans une enveloppe"],
  ["Cartes d'agent (8 par feuille)", 1, '2', true, '« Noms de code »'],
  ['Affiche du radar', 1, '1', false, "« Le radar tourne ». L'animateur la tient devant lui"],
  ['Messages sans paroles (12)', 1, '1', true, '« Messages sans paroles », 4 cartes par équipe'],
  ['Mot de passe codé (3 bandes)', 1, '1', true, "« Le mot en morceaux ». Cacher les bandes dans la salle avant la séance"],
  ['Alphabet bloup', 1, '3', false, '« Le mot en morceaux », puis le message secret du rapport'],
  ['Cartes créatures (8)', 1, '1', true, '« Les créatures impossibles »'],
  ['Cravate de Monsieur Pareil', 1, '1', true, "« L'interrogatoire »"],
  ['Badges du carnaval (8 par feuille)', 1, '2', true, "« Opération Carnaval »"],
  ['Morceau de roue', 1, '1', false, '« Le rapport de mission »'],
], ['Trois enveloppes pour cacher les bandes du mot de passe', 'Une lampe de poche pour le radar', 'Du ruban adhésif, des feutres et des ciseaux'])
  + memo('m', '6-7 ans', "Le mot de passe : BI, ZAR, RE. Le secret : Monsieur Pareil fait « hip-bloup » quand on lui dit quelque chose de gentil ou de drôle, parce qu'il est content.")
  + page(`<div class="box" style="flex:1"><h1 style="font-size:30pt">Ordre de mission</h1><p class="sub">Ultra-secret. À lire à voix très basse.</p><div class="letter">
  <p>Agents,</p><br><p>Sur la planète Bloup, le carnaval est interdit. Tout le monde doit être pareil. Un radar surveille les rues.</p><br>
  <p><strong>Votre mission :</strong></p><p>1. Entrer sans se faire repérer.</p><p>2. Retrouver ceux qui ont été écartés.</p><p>3. Détraquer le radar.</p><br>
  <p>Ce message s'autodétruira dans cinq secondes. Ou demain. Je n'ai pas bien réglé la minuterie.</p><br><p>Votre chef, Bubulix</p><br><p style="font-size:13pt">P.-S. : si vous trouvez mon sandwich, il est à moi.</p></div></div>`)
  + grid(rep(8, '<div class="w">Agent secret de Bloup</div><div class="lab">Nom de code</div><div class="line"></div><div class="lab">Mon humeur du jour</div><div class="line"></div>'), 2, 4)
  + page(`<svg viewBox="0 0 170 170" style="width:165mm"><g fill="none" stroke="#111" stroke-width="2"><circle cx="85" cy="85" r="80"/><circle cx="85" cy="85" r="55"/><circle cx="85" cy="85" r="30"/><path d="M85 5V165M5 85H165"/></g><path d="M85 85 L85 5 A80 80 0 0 1 154.3 45 Z" fill="#cfcfcf" stroke="#111" stroke-width="2"/><circle cx="85" cy="85" r="9"/></svg><div class="t" style="font-size:44pt;margin-top:10mm">Radar à Différences</div><div style="font-size:20pt;margin-top:4mm">Si tu dépasses, je fais POUET</div>`, 'poster')
  + grid(msgs.map((m) => `<div class="tag">Sans dire un mot</div><div class="w">${m}</div>`), 2, 6)
  + grid(['ZAR', 'RE', 'BI'].map((w) => `${coded(w, 34)}<div class="tag" style="margin:6mm 0 0">Mot de passe, un morceau sur trois</div>`), 1, 3)
  + page(`<h1>L'alphabet bloup</h1><p class="sub">Pour décoder les messages, et en écrire.</p><div class="grid" style="grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(7,1fr)">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => `<div style="display:flex;align-items:center;gap:5mm"><span style="font-size:26pt;font-weight:800;width:11mm">${c}</span>${glyph(c, 17)}</div>`).join('')}</div>`)
  + grid(creatures.map(([a, b]) => `<div class="tag">Créature impossible, par terre :</div><div class="w" style="font-size:24pt">${a}</div><div class="w" style="font-size:24pt">${b}</div><div class="s">Son nom ? Son cri ?</div>`), 2, 4)
  + tie()
  + grid(rep(8, badge('Agent', 'Ma bizarrerie')), 2, 4)
  + wheel()

// ---------- 8-10 ans ----------
const roles = [['Porte-parole', "Annonce les décisions du groupe, même quand il n'est pas d'accord avec elles."], ['Gardien du temps', "Surveille le chrono et prévient à mi-temps, puis à une minute de la fin."], ['Observateur', "Regarde qui n'a pas encore parlé et lui propose la parole."], ['Archiviste', "Note les mots importants. Ils resserviront à la fin de la mission."]]
const crit = ['La personne a les bras croisés.', 'La personne dit bonjour.', 'La personne touche son visage.', 'La personne regarde le sol.', 'La personne sourit.', 'La personne dit « s’il vous plaît ».', 'La personne a une main dans le dos.', 'La personne se tient sur une jambe.', 'La personne pose une question.', 'La personne dit son prénom en dernier.', 'La personne attend trois secondes avant de parler.', 'La personne fait un pas en arrière.']
const starts = ["Un Bloup est refusé à l'entrée pour une raison complètement absurde.", 'Le gardien découvre qu’il doit se refuser lui-même.', 'Dans une ville, tout le monde est exactement pareil. Un matin, quelqu’un éternue différemment.', 'Deux amis font la queue. Un seul a le droit d’entrer.', 'Le tout premier jour d’un gardien qui ne comprend pas la règle.', 'Dix ans plus tard, un refusé revient. Il est devenu célèbre.']
const debate = ["Une règle peut être injuste même si on l'a faite pour protéger.", "Quand on voit quelqu'un être mis de côté et qu'on ne dit rien, on est un peu responsable.", 'Monsieur Pareil mérite qu’on lui pardonne.', 'Pour être accepté dans un groupe, il faut parfois faire semblant.']
const grands = cover('8-10 ans', "l'équipe de crise", [
  ['Aide-mémoire', 1, '1', false, 'Toute la séance'],
  ['Cartes rôles (4)', 1, '1', true, "« Le bulletin de l'équipe »"],
  ['Déposition de Bubulix', 1, '3', false, '« Le témoin peu fiable », une par équipe'],
  ['Critères secrets (12)', 1, '1', true, '« Le critère secret ». Les gardiens en tirent un'],
  ['Le marché', 1, '1', false, "« Le marché ». Le groupe signe, déchire ou modifie"],
  ['Points de départ (6)', 1, '1', true, '« La scène qui fait changer d’avis », une carte par équipe'],
  ["D'accord / Pas d'accord", 2, '1', false, '« Le débat mouvant ». Une affiche sur chaque mur'],
  ['Phrases à débattre (4)', 1, '1', true, '« Le débat mouvant »'],
  ['Bulletins de vote (12)', 1, '1', true, '« Que devient la règle ? »'],
  ['Cravate de Monsieur Pareil', 1, '1', true, 'Dès « La frontière »'],
  ['Message de Z.', 1, '1', false, '« Zip. ». Le plier et le glisser sous la porte'],
  ['Morceau de roue', 1, '1', false, '« La loi du carnaval »'],
], ['Une enveloppe pour le message de Z.', 'Une boîte pour les bulletins de vote', 'Une vraie clé pour « La clé invisible »', 'Du ruban adhésif, des stylos et des ciseaux'])
  + memo('g', '8-10 ans', "Les quatre contradictions : nuit et plein soleil ; tout seul et avec son cousin ; un panneau sans rien d'écrit ; laissé entrer mais resté dehors. Le secret : Monsieur Pareil fait « hip-bloup » quand il est heureux, et on s'est moqué de lui toute son enfance.")
  + grid(roles.map(([r, d]) => `<div class="tag">Équipe de crise</div><div class="w" style="font-size:22pt">${r}</div><div class="s" style="font-size:13pt">${d}</div>`), 2, 2)
  + page(`<div class="box" style="flex:1"><h1>Déposition du témoin</h1><p class="sub">Témoin : Bubulix. Dossier : planète Bloup.</p><div class="letter" style="font-size:18pt;line-height:1.75">
  <p>« Je suis arrivé sur Bloup de nuit, en plein soleil. J'étais tout seul, et mon cousin peut le confirmer, il était à côté de moi. On a vu un grand panneau : "Carnaval interdit". Il n'y avait rien d'écrit dessus. Le gardien m'a laissé entrer tout de suite, alors je suis resté dehors toute la journée. »</p></div>
  <h2 style="margin-top:12mm">Ce qui cloche</h2>${'<div class="line" style="height:12mm"></div>'.repeat(5)}<h2 style="margin-top:9mm">Notre question au témoin</h2><div class="line" style="height:12mm"></div></div>`)
  + grid(crit.map((c) => `<div class="tag">Critère secret : on entre si…</div><div class="w" style="font-size:14pt">${c}</div>`), 2, 6)
  + page(`<div class="box" style="flex:1;display:flex;flex-direction:column"><h1>Proposition confidentielle</h1><p class="sub">De : Monsieur Pareil, gardien de l'entrée</p><div class="letter"><p>Je vous propose un marché.</p><br>
  <p>Article 1. Vous entrez sur Bloup, tout de suite.</p><p>Article 2. Les autres restent dehors.</p><p>Article 3. Vous ne posez plus de questions.</p><br><p>Cette offre est valable deux minutes.</p></div>
  <h2 style="margin-top:12mm">Nos modifications, s'il y en a</h2>${'<div class="line" style="height:12mm"></div>'.repeat(4)}<div style="margin-top:auto;display:flex;justify-content:space-between"><span>Signature du gardien : <em>M. Pareil</em></span><span>Pour l'équipe : ______________________</span></div></div>`)
  + grid(starts.map((s) => `<div class="tag">Votre scène commence ici</div><div class="w" style="font-size:15pt">${s}</div><div class="s">6 minutes pour préparer, 2 minutes pour jouer</div>`), 2, 3)
  + poster("D'accord", 100) + poster("Pas d'accord", 100)
  + grid(debate.map((d) => `<div class="w" style="font-size:24pt;line-height:1.3">${d}</div>`), 1, 4)
  + grid(rep(12, '<div style="text-align:left;font-size:11pt"><strong>Que devient la règle ?</strong><div style="margin-top:2mm">☐ On la supprime</div><div>☐ On la remplace : « On a le droit d’être différent, pas de se moquer »</div><div>☐ Les refusés la réécrivent avec Monsieur Pareil</div></div>'), 2, 6)
  + tie()
  + page(`<div class="letter" style="font-style:italic;font-size:23pt;line-height:1.7;transform:rotate(-2deg);margin:30mm 8mm"><p>Beau travail.</p><p>Je sais qui a cassé la Grande Roue.</p><p>Je peux vous aider à trouver les autres morceaux.</p><p>En échange, ne dites à personne que je vous ai écrit.</p><p><strong>Surtout pas à Bubulix.</strong></p><p style="text-align:right;font-size:44pt">Z.</p></div>`)
  + wheel()

;(async () => {
  fs.mkdirSync(out, { recursive: true })
  const b = await chromium.launch()
  const p = await b.newPage()
  for (const [name, body] of [['3-5-ans', petits], ['6-7-ans', moyens], ['8-10-ans', grands]]) {
    // Typographie française : apostrophes courbes et espaces insécables.
    const typo = body.replace(/(\p{L})'(\p{L})/gu, '$1’$2').replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1')
    await p.setContent(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Le carnaval des Bloups, pochette ${name.replace('-ans', ' ans')}</title><style>${css}</style></head><body>${typo}</body></html>`)
    await p.evaluate(() => document.fonts.ready)
    const over = await p.evaluate(() => [...document.querySelectorAll('.page,.card,.box')].flatMap((e, i) => (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2 ? [`${i} ${e.className} ${e.innerText.slice(0, 40)}`] : [])))
    if (over.length) console.warn(name, 'débordements :', over)
    await p.pdf({ path: path.join(out, `carnaval-des-bloups-${name}.pdf`), preferCSSPageSize: true, printBackground: true })
  }
  await b.close()
})()
