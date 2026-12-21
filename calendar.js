function dayKey(date = new Date(), offset = 0) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
function recent(entries, days, today = new Date()) {
    const start = dayKey(today, 1-days), end = dayKey(today);
    return Object.values(entries).filter(e => e.date >= start && e.date <= end);
}
function streaks(entries, today = new Date()) {
    let checkinStreak = 0, greenStreak = 0;
    const start = entries[dayKey(today)] ? 0 : -1;
    for (let i = start; ; i--) {
        const entry = entries[dayKey(today, i)];
        if (!entry) break;
        if (greenStreak === checkinStreak && entry.status === 'green') greenStreak++;
        checkinStreak++;
    }
    return { greenStreak, checkinStreak };
}
