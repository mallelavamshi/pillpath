// PillPath: interactions through a liver enzyme (FDA table): one medicine, food or herb blocks or speeds up
// the enzyme that clears others. Skips pairs DDInter already lists directly. Params: $patient.
MATCH (pt:Patient {id: $patient})-[:TAKES]->(p1:Product)-[:CONTAINS]->(a:Ingredient)-[m:INHIBITS|INDUCES]->(e:Enzyme)<-[s:METABOLIZED_BY]-(b:Ingredient)<-[:CONTAINS]-(p2:Product)<-[:TAKES]-(pt)
WHERE a <> b AND NOT (a)-[:INTERACTS_WITH]-(b)
MATCH path = (d1:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p1)-[:CONTAINS]->(a)-[m]->(e)<-[s]-(b)<-[:CONTAINS]-(p2)<-[:PRESCRIBED {for_patient: $patient}]-(d2:Prescriber)
WITH a, e, type(m) AS how, m.strength AS strength, collect(path) AS paths, head(collect(p1.name)) AS cause,
     collect(DISTINCT b.name + ' (' + p2.name + ')') AS affected, collect(p1.name) + collect(p2.name) AS pn,
     collect({id: d1.id, name: d1.name, specialty: d1.specialty}) + collect({id: d2.id, name: d2.name, specialty: d2.specialty}) AS dn
RETURN 'enzyme' AS kind,
       CASE strength WHEN 'strong' THEN 'strong' WHEN 'moderate' THEN 'moderate' ELSE 'minor' END AS severity,
       cause + CASE how WHEN 'INHIBITS' THEN ' slows ' ELSE ' speeds up ' END + e.name +
         ', the liver enzyme that clears ' + reduce(s = head(affected), x IN tail(affected) | s + ', ' + x) +
         CASE how WHEN 'INHIBITS' THEN ': levels can build up' ELSE ': they may stop working' END AS title,
       paths AS path,
       reduce(acc = [], x IN pn | CASE WHEN x IN acc THEN acc ELSE acc + [x] END) AS products,
       reduce(acc = [], x IN dn | CASE WHEN x IN acc THEN acc ELSE acc + [x] END) AS prescribers
