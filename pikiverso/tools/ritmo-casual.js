const { run } = require('./sim.js');
const days = +process.argv[2] || 30;
const r = run({ hours:days * 24, sessions:[[8, 8.5], [13, 13.5], [20, 21.5]], keepers:true, keeperValue:1.5, migrate:true, migMin:30 });
const L = r.log, pick = ['hab3','hab5','hab7','all20','lvl10','world2','mig1','mig2','world3','world4','world5','world6'];
console.log('CASUAL 2.5h/día:', pick.filter(k=>L[k]!==undefined).map(k => k + '=' + (L[k]/3600).toFixed(1) + 'h juego (~día ' + (L[k]/3600/2.5+1).toFixed(0) + ')').join('  '));
console.log('final', days, 'días', r.playH+'h', 'lvl', r.lvl, 'mundos', r.worlds, 'migr', r.migr, 'semillas', r.seeds, 'inc', r.income, 'logros', r.ach);
