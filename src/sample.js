// Synthetic scores for a small two-island search. No private experiment data is embedded.
export function sampleTrace(){
  const scores=[.32,.43,.42,.48,.37,.56,.66,.47,.51,.71,.61,.75,.65,.73,.86,.58,.88,.81,.84,.92,.86,.79,.91,.97];
  return scores.map((value,i)=>{
    const prev=i===0?0:i-1, k=i<2?prev:i-(i%5===0?1:2);
    return {iteration:i+1,child_id:'P'+(i+1),parent_id:i===0?'seed':'P'+(k+1),
      island_id:i%2,parent_metrics:{combined_score:i===0?.2:scores[k],latency:Math.round(120-60*scores[k])},
      child_metrics:{combined_score:value,latency:Math.round(120-60*value)}};
  });
}
