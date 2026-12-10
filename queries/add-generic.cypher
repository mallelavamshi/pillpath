// PillPath: add a generic ingredient that is not in the product catalog, as its own product. Params as add-medicine plus $name.
MATCH (i:Ingredient {name: $name})
MERGE (p:Product {id: 'generic-' + replace($name, ' ', '-')})
  ON CREATE SET p.name = $name, p.kind = 'generic'
MERGE (p)-[:CONTAINS]->(i)
RETURN p.id AS id
