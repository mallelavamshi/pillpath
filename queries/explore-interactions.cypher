// PillPath: every known interaction among the patient's own ingredients. Params: $patient.
MATCH (pt:Patient {id: $patient})-[:TAKES]->(:Product)-[:CONTAINS]->(a:Ingredient)-[r:INTERACTS_WITH]-(b:Ingredient)<-[:CONTAINS]-(:Product)<-[:TAKES]-(pt)
WHERE a.name < b.name
RETURN DISTINCT a.name AS a, b.name AS b, r.level AS level
