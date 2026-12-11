const trophyMarks = {
 A1: ['lega-a', 'Campione Piloti Lega A'],
 B1: ['lega-b', 'Campione Piloti Lega B'],
 team: ['costruttori', 'Campione Costruttori']
};

function awardMark(slot, height = 28, decorative = false) {
 const trophy = Object.hasOwn(trophyMarks, slot) ? trophyMarks[slot] : null;
 if (!trophy) return ['🥇', '🥈', '🥉'][Number(slot[1]) - 1] || '';
 const [file, label] = trophy;
 const width = Math.round(height * (slot === 'team' ? 120 : 128) / 192);
 return `<img src="assets/trophies/${file}.png" width="${width}" height="${height}" alt="${decorative?'':label}" style="object-fit:contain;vertical-align:middle" decoding="async">`;
}
