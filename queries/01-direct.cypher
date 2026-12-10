// PillPath: direct interactions between two of the patient's medicines (DDInter 2.0).
// Params: $patient. One row per interacting ingredient pair, with the full doctor-to-doctor path.
MATCH (pt:Patient {id: $patient})-[:TAKES]->(p1:Product)-[:CONTAINS]->(a:Ingredient)-[r:INTERACTS_WITH]-(b:Ingredient)<-[:CONTAINS]-(p2:Product)<-[:TAKES]-(pt)
WHERE a.name < b.name AND p1 <> p2
MATCH path = (d1:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p1)-[:CONTAINS]->(a)-[r]-(b)<-[:CONTAINS]-(p2)<-[:PRESCRIBED {for_patient: $patient}]-(d2:Prescriber)
WITH a, b, r, collect(path) AS paths, collect(p1.name) AS pn1, collect(p2.name) AS pn2,
     collect({id: d1.id, name: d1.name, specialty: d1.specialty}) + collect({id: d2.id, name: d2.name, specialty: d2.specialty}) AS dn
OPTIONAL MATCH (a)-[:RAISES_RISK_OF]->(fx:Effect)<-[:RAISES_RISK_OF]-(b)
WITH a, b, r, paths, pn1, pn2, dn, collect(fx.name) AS why
RETURN 'direct' AS kind,
       CASE r.level WHEN 'Major' THEN 'major' WHEN 'Moderate' THEN 'moderate' ELSE 'minor' END AS severity,
       head(pn1) + ' + ' + head(pn2) + ': ' + a.name + ' and ' + b.name + ' interact (' + r.level + ')' AS title,
       head(paths) AS path,
       reduce(acc = [], x IN pn1 + pn2 | CASE WHEN x IN acc THEN acc ELSE acc + [x] END) AS products,
       reduce(acc = [], x IN dn | CASE WHEN x IN acc THEN acc ELSE acc + [x] END) AS prescribers,
       why
