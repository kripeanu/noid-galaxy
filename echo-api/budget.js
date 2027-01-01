export function initBudget(sql) {
  sql.exec("CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, used INTEGER NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS clients (day TEXT NOT NULL, source TEXT NOT NULL, used INTEGER NOT NULL, PRIMARY KEY(day,source))");
}
export function reserveBudget(storage,limit,source,day) {
  if(!Number.isInteger(limit)||limit<1||limit>25||typeof source!=="string"||!(/^[0-9a-f]{64}$/.test(source)))return false;
  return storage.transactionSync(()=>{
    const sql=storage.sql;
    const used=sql.exec("SELECT used FROM daily WHERE day=?",day).toArray()[0]?.used??0;
    const client=sql.exec("SELECT used FROM clients WHERE day=? AND source=?",day,source).toArray()[0]?.used??0;
    if(used>=limit||client>=3)return false;
    sql.exec("DELETE FROM daily WHERE day < ?",day);
    sql.exec("DELETE FROM clients WHERE day < ?",day);
    sql.exec("INSERT INTO daily(day,used) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET used=used+1",day);
    sql.exec("INSERT INTO clients(day,source,used) VALUES (?,?,1) ON CONFLICT(day,source) DO UPDATE SET used=used+1",day,source);
    return true;
  });
}
