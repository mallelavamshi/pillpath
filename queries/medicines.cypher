// PillPath: the patient's medicines with who prescribed each. Params: $patient.
MATCH (pt:Patient {id: $patient})-[t:TAKES]->(p:Product)
OPTIONAL MATCH (d:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p)
RETURN p.id AS id, p.name AS name, p.kind AS kind, t.dose AS dose, d.id AS doctor,
       [(p)-[:CONTAINS]->(i:Ingredient) | i.name] AS ingredients
ORDER BY name
