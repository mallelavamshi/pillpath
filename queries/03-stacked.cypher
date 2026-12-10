// PillPath: stacked risks: two or more of the patient's ingredients raise the same risk. Params: $patient.
MATCH (pt:Patient {id: $patient})-[:TAKES]->(p:Product)-[:CONTAINS]->(i:Ingredient)-[:RAISES_RISK_OF]->(e:Effect)
MATCH path = (d:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p)-[:CONTAINS]->(i)-[:RAISES_RISK_OF]->(e)
WITH e, collect(path) AS paths, collect(DISTINCT i.name) AS ings, collect(DISTINCT p.name) AS prods,
     collect(DISTINCT {id: d.id, name: d.name, specialty: d.specialty}) AS docs
WHERE size(ings) >= 2
RETURN 'stacked' AS kind,
       CASE WHEN size(ings) >= 3 THEN 'stacked' ELSE 'moderate' END AS severity,
       toString(size(prods)) + ' of his medicines add to the same risk: ' + toLower(e.name) AS title,
       paths AS path, prods AS products, docs AS prescribers
