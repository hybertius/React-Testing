// Pure membership measurement, without React: when does the array scan stop being the cheaper choice?
// Run as: node src/scratch/membership.mjs
function time(label, run, count) {
  // Warm up first: without this the smallest cases become slower than the large ones (JIT interprets before it optimises).
  for (let i = 0; i < 2000; i++) run(i);
  const samples = [];
  for (let batch = 0; batch < 5; batch++) {
    const start = process.hrtime.bigint();
    for (let i = 0; i < count; i++) run(i);
    samples.push(Number(process.hrtime.bigint() - start) / count);
  }
  samples.sort((a, b) => a - b);
  return `${label}: ${samples[2].toFixed(0)} ns/op`;
}

for (const card of [8, 200]) {
  for (const length of [1, 5, 20, 100, 500]) {
    // Membership list with `length` ids, id 0 is a hit, the upper ones are a miss.
    const list = Array.from({ length }, (_, i) => i + 1);
    const set = new Set(list);
    const ids = Array.from({ length: card }, (_, i) => i);

    const scan = time(`scan  ${card} card × ${length} id`, () => {
      let r = 0;
      for (const id of ids) if (list.includes(id)) r++;
      return r;
    }, 2000);

    const has = () => {
      let r = 0;
      for (const id of ids) if (set.has(id)) r++;
      return r;
    };
    const hit = time(`has    ${card} card × ${length} id`, has, 2000);

    // The way we actually use it in a render: the list is rebuilt every time.
    const build = time(`build+has ${card} card × ${length} id`, () => {
      const s = new Set(list);
      let r = 0;
      for (const id of ids) if (s.has(id)) r++;
      return r;
    }, 2000);

    console.log(`\n${card} card, ${length} in the list\n  ${scan}\n  ${hit}\n  ${build}`);
  }
}
