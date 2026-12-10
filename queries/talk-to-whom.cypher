// PillPath: which two doctors (Major/Moderate interactions and strong/moderate enzyme effects only) (or the store shelf) need to talk, and about what. Params: $patient.
CALL {
  MATCH (d1:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p1:Product)-[:CONTAINS]->(:Ingredient)-[r:INTERACTS_WITH]-(:Ingredient)<-[:CONTAINS]-(p2:Product)<-[:PRESCRIBED {for_patient: $patient}]-(d2:Prescriber)
  WHERE d1.id < d2.id AND r.level IN ['Major', 'Moderate']
  RETURN d1 AS x, d2 AS y, p1.name + ' + ' + p2.name AS issue
  UNION
  MATCH (d1:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p1:Product)-[:CONTAINS]->(a:Ingredient)-[m:INHIBITS|INDUCES]->(:Enzyme)<-[:METABOLIZED_BY]-(b:Ingredient)<-[:CONTAINS]-(p2:Product)<-[:PRESCRIBED {for_patient: $patient}]-(d2:Prescriber)
  WHERE d1 <> d2 AND m.strength IN ['strong', 'moderate']
  RETURN CASE WHEN d1.id < d2.id THEN d1 ELSE d2 END AS x, CASE WHEN d1.id < d2.id THEN d2 ELSE d1 END AS y, p1.name + ' + ' + p2.name AS issue
}
WITH x, y, collect(DISTINCT issue) AS issues
RETURN x.id AS a_id, x.name AS doctor_a, x.specialty AS specialty_a, y.id AS b_id, y.name AS doctor_b, y.specialty AS specialty_b, issues
ORDER BY size(issues) DESC
