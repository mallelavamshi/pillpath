// PillPath: add a catalog product to the patient's list (idempotent). Params: $patient, $product (id), $prescriber (id), $dose.
MATCH (pt:Patient {id: $patient}), (p:Product {id: $product}), (d:Prescriber {id: $prescriber})
OPTIONAL MATCH (other:Prescriber)-[old:PRESCRIBED {for_patient: $patient}]->(p) WHERE other <> d
DELETE old
WITH DISTINCT pt, p, d
MERGE (pt)-[t:TAKES]->(p) SET t.dose = $dose
MERGE (d)-[:PRESCRIBED {for_patient: $patient}]->(p)
MERGE (pt)-[:SEES]->(d)
RETURN p.name AS name
