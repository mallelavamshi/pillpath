// PillPath: "Can he have this?" Checks one product or generic ingredient against everything the patient takes,
// without adding it. Params: $patient, $q (exact name, lowercase). Zero rows = nothing found in PillPath's data.
CALL {
  MATCH (c:Product)-[:CONTAINS]->(x:Ingredient) WHERE toLower(c.name) = $q RETURN c.name AS cand, x
  UNION
  MATCH (x:Ingredient {name: $q}) WHERE NOT EXISTS { MATCH (c:Product) WHERE toLower(c.name) = $q } RETURN x.name AS cand, x
}
CALL {
  WITH cand, x
  MATCH path = (x)-[r:INTERACTS_WITH]-(b:Ingredient)<-[:CONTAINS]-(p2:Product)<-[:PRESCRIBED {for_patient: $patient}]-(d:Prescriber)
  WHERE (:Patient {id: $patient})-[:TAKES]->(p2) AND toLower(p2.name) <> $q
  RETURN 'direct' AS kind, CASE r.level WHEN 'Major' THEN 'major' WHEN 'Moderate' THEN 'moderate' ELSE 'minor' END AS severity,
         cand + ' + ' + p2.name + ': ' + x.name + ' and ' + b.name + ' interact (' + r.level + ')' AS title,
         [path] AS path, [cand, p2.name] AS products, [{id: d.id, name: d.name, specialty: d.specialty}] AS prescribers
  UNION
  WITH cand, x
  MATCH path = (x)-[m:INHIBITS|INDUCES]->(e:Enzyme)<-[:METABOLIZED_BY]-(b:Ingredient)<-[:CONTAINS]-(p2:Product)<-[:PRESCRIBED {for_patient: $patient}]-(d:Prescriber)
  WHERE (:Patient {id: $patient})-[:TAKES]->(p2) AND toLower(p2.name) <> $q AND NOT (x)-[:INTERACTS_WITH]-(b)
  RETURN 'enzyme' AS kind, CASE m.strength WHEN 'strong' THEN 'strong' WHEN 'moderate' THEN 'moderate' ELSE 'minor' END AS severity,
         cand + CASE type(m) WHEN 'INHIBITS' THEN ' slows ' ELSE ' speeds up ' END + e.name + ', which clears ' + b.name + ' (' + p2.name + ')' AS title,
         [path] AS path, [cand, p2.name] AS products, [{id: d.id, name: d.name, specialty: d.specialty}] AS prescribers
  UNION
  WITH cand, x
  MATCH path = (x)-[:METABOLIZED_BY]->(e:Enzyme)<-[m:INHIBITS|INDUCES]-(b:Ingredient)<-[:CONTAINS]-(p2:Product)<-[:PRESCRIBED {for_patient: $patient}]-(d:Prescriber)
  WHERE (:Patient {id: $patient})-[:TAKES]->(p2) AND toLower(p2.name) <> $q AND NOT (x)-[:INTERACTS_WITH]-(b)
  RETURN 'enzyme' AS kind, CASE m.strength WHEN 'strong' THEN 'strong' WHEN 'moderate' THEN 'moderate' ELSE 'minor' END AS severity,
         p2.name + CASE type(m) WHEN 'INHIBITS' THEN ' slows ' ELSE ' speeds up ' END + e.name + ', which clears ' + x.name + ' (' + cand + ')' AS title,
         [path] AS path, [cand, p2.name] AS products, [{id: d.id, name: d.name, specialty: d.specialty}] AS prescribers
  UNION
  WITH cand, x
  MATCH (x)-[:RAISES_RISK_OF]->(e:Effect)
  MATCH path = (d:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p2:Product)-[:CONTAINS]->(b:Ingredient)-[:RAISES_RISK_OF]->(e)
  WHERE (:Patient {id: $patient})-[:TAKES]->(p2) AND toLower(p2.name) <> $q AND b <> x
  MATCH xp = (x)-[:RAISES_RISK_OF]->(e)
  WITH cand, e, xp, collect(path) AS paths, collect(DISTINCT p2.name) AS prods, collect(DISTINCT {id: d.id, name: d.name, specialty: d.specialty}) AS docs
  RETURN 'stacked' AS kind, CASE WHEN size(prods) >= 2 THEN 'stacked' ELSE 'moderate' END AS severity,
         cand + ' adds to a risk he already has: ' + toLower(e.name) AS title,
         [xp] + paths AS path, [cand] + prods AS products, docs AS prescribers
  UNION
  WITH cand, x
  MATCH path = (d:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p2:Product)-[:CONTAINS]->(x)
  WHERE (:Patient {id: $patient})-[:TAKES]->(p2) AND toLower(p2.name) <> $q
  RETURN 'duplicate' AS kind, 'strong' AS severity,
         cand + ' contains ' + x.name + ', which he already takes in ' + p2.name AS title,
         [path] AS path, [cand, p2.name] AS products, [{id: d.id, name: d.name, specialty: d.specialty}] AS prescribers
}
RETURN kind, severity, title, path, products, prescribers
