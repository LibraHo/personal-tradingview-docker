type Value = number | null;

export const kdjSignalColors = {
  '低位金叉': '#ff00ff',
  '高位死叉': '#00ff00',
  '连续极值': '#ffff00',
};

export function kdjCandleSignals(ks: Value[], ds: Value[]) {
  const values: Record<keyof typeof kdjSignalColors, Value[]> = {
    '低位金叉': [], '高位死叉': [], '连续极值': [],
  };
  let lowRun = 0, highRun = 0;
  for (let i = 0; i < ks.length; i++) {
    const k = ks[i], d = ds[i], prevK = ks[i - 1], prevD = ds[i - 1];
    lowRun = k != null && d != null && Math.max(k, d) <= 25 ? lowRun + 1 : 0;
    highRun = k != null && d != null && Math.min(k, d) >= 75 ? highRun + 1 : 0;
    let golden = false, dead = false;
    if (k != null && d != null && prevK != null && prevD != null) {
      const before = prevK - prevD, after = k - d;
      if ((before <= 0 && after > 0) || (before >= 0 && after < 0)) {
        const fraction = before / (before - after);
        const height = prevD + fraction * (d - prevD);
        golden = after > 0 && height <= 25;
        dead = after < 0 && height >= 75;
      }
    }
    values['低位金叉'].push(golden ? 1 : null);
    values['高位死叉'].push(dead ? 1 : null);
    values['连续极值'].push(!golden && !dead && (lowRun >= 3 || highRun >= 3) ? 1 : null);
  }
  return values;
}
