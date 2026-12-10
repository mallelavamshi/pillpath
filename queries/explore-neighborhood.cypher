// PillPath: the patient's neighborhood (who prescribed what, and what it contains). Params: $patient.
MATCH (pt:Patient {id: $patient})-[:TAKES]->(p:Product)-[:CONTAINS]->(i:Ingredient)
OPTIONAL MATCH (d:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p)
RETURN d.id AS doctor, d.name AS doctorName, d.specialty AS specialty, p.id AS product, p.name AS productName, i.name AS ingredient
ORDER BY doctor, productName, ingredient
