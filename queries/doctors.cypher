// PillPath: the patient and everyone who prescribes for them (including the store shelf). Params: $patient.
MATCH (pt:Patient {id: $patient})
MATCH (d:Prescriber)
RETURN pt.name AS patient, pt.age AS age, d.id AS id, d.name AS name, d.specialty AS specialty
ORDER BY CASE d.id WHEN 'self' THEN 1 ELSE 0 END, d.name
