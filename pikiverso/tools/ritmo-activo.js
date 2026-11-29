const { run, fmtT } = require('./sim.js');
const r = run({ hours:+process.argv[2] || 40, always:true, keepers:true, migrate:true, migMin:30 });
const L = r.log, pick = ['hab1','hab3','h0L25','hab5','hab7','h0L100','all20','all25','all40','lvl5','lvl10','world2','mig1','mig2','mig3','lvl20','world3','world4','lvl30','world5','world6'];
console.log(pick.filter(k=>L[k]!==undefined).map(k => k + '=' + (L[k]/3600).toFixed(2) + 'h').join('  '));
console.log('final', r.playH+'h', 'lvl', r.lvl, 'worlds', r.worlds, 'migr', r.migr, 'seeds', r.seeds, 'inc', r.income, 'pass', r.pass, 'ach', r.ach);
