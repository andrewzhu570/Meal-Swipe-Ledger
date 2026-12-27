const estDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',  
}); // Format dates in EST (America/Toronto) so it appears YYYY-MM-DD

export function buildSpendingTrendData(swipes = []) {
  const countByDate = {};

  for (const swipe of swipes) {
    if (!swipe?.timestamp || swipe.is_dining_dollars) continue;
    const dateKey = estDate.format(new Date(swipe.timestamp));
    countByDate[dateKey] = (countByDate[dateKey] || 0) + 1;
  }

  let cumulativeTotal = 0;

  return Object.entries(countByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dailyCount]) => {
      cumulativeTotal += dailyCount;
      return {
        date,
        dailyCount,
        cumulativeTotal,
      };
    });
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