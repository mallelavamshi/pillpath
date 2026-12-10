// PillPath: remove a product from the patient's list. Params: $patient, $product (id).
MATCH (pt:Patient {id: $patient})-[t:TAKES]->(p:Product {id: $product})
OPTIONAL MATCH (:Prescriber)-[r:PRESCRIBED {for_patient: $patient}]->(p)
DELETE t, r
