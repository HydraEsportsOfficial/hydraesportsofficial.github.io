const trophyMarks = {
 A1: ['lega-a', 'Campione Piloti Lega A'],
 B1: ['lega-b', 'Campione Piloti Lega B'],
 team: ['costruttori', 'Campione Costruttori']
};

function awardMark(slot, height = 28, decorative = false, altText = null) {
 const trophy = Object.hasOwn(trophyMarks, slot) ? trophyMarks[slot] : null;
 if (!trophy) return ['🥇', '🥈', '🥉'][Number(slot[1]) - 1] || '';
 const [file, label] = trophy;
 const width = Math.round(height * (slot === 'team' ? 120 : 128) / 192);
 return `<img src="assets/trophies/${file}.png" width="${width}" height="${height}" alt="${decorative?'':altText??label}" style="object-fit:contain;vertical-align:middle" decoding="async">`;
}

function standingTrophy(league) {
 const mark = league === 'team'
  ? awardMark('team', 48, false, 'Primo posto Costruttori')
  : ['A','B'].includes(league) ? awardMark(league + '1', 48, false, 'Primo posto Lega ' + league) : '';
 return mark ? `<span class="standings-trophy">${mark}</span>` : '';
}
