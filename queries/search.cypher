// PillPath: find products (brand, store-bought, food, herb) and generic ingredients by name. Params: $q (lowercase).
MATCH (p:Product) WHERE toLower(p.name) CONTAINS $q
RETURN p.id AS id, p.name AS name, p.kind AS kind, [(p)-[:CONTAINS]->(i:Ingredient) | i.name] AS ingredients
UNION
MATCH (i:Ingredient) WHERE i.name CONTAINS $q AND i.ddinter_id IS NOT NULL
RETURN 'ing:' + i.name AS id, i.name AS name, 'generic' AS kind, [i.name] AS ingredients
