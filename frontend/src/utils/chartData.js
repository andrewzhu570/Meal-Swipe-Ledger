export function buildSpendingTrendData(swipes) {
    const totalsByDate = {};
    for (const swipe of swipes) {
        const dateKey = new Date(swipe.timestamp).toISOString().slice(0, 10);
        totalsByDate[dateKey] = (totalsByDate[dateKey] || 0) + 1
    }

    let cumulative = 0;

    return Object.entries(totalByDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, total]) => {cumulative += total; return { date, total: cumulative }; });
}

export function buildLocationCountData(swipes, limit = 8) {
    const countsByLocation = {};
    for (const swipe of swipes) {
        const loc = swipe.location?.trim() || 'Unknown';
        countsByLocation[loc] = (countsByLocation[loc] || 0) + 1;
    }

    return Object.entries(countsByLocation)
        .map(([location, visits]) => ({ location, visits }))
        .sort((a, b) => b.visits - a.visits)
        .slice(0, limit);
}