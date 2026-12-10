// PillPath: the same ingredient in two or more products (easy to take too much). Params: $patient.
MATCH (pt:Patient {id: $patient})-[:TAKES]->(p:Product)-[:CONTAINS]->(i:Ingredient)
MATCH path = (d:Prescriber)-[:PRESCRIBED {for_patient: $patient}]->(p)-[:CONTAINS]->(i)
WITH i, collect(path) AS paths, collect(DISTINCT p.name) AS prods, collect(DISTINCT {id: d.id, name: d.name, specialty: d.specialty}) AS docs
WHERE size(prods) >= 2
RETURN 'duplicate' AS kind, 'strong' AS severity,
       i.name + ' is in ' + toString(size(prods)) + ' of his medicines (' + reduce(s = head(prods), x IN tail(prods) | s + ' and ' + x) + '): easy to take a double dose' AS title,
       paths AS path, prods AS products, docs AS prescribers
