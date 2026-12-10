// The same .cypher files the CLI and pytest run (repo-root queries/).
import direct from '../../../queries/01-direct.cypher?raw';
import enzyme from '../../../queries/02-enzyme.cypher?raw';
import stacked from '../../../queries/03-stacked.cypher?raw';
import duplicate from '../../../queries/04-duplicate.cypher?raw';
import canHave from '../../../queries/can-have.cypher?raw';
import search from '../../../queries/search.cypher?raw';
import talkToWhom from '../../../queries/talk-to-whom.cypher?raw';
import addMedicine from '../../../queries/add-medicine.cypher?raw';
import addGeneric from '../../../queries/add-generic.cypher?raw';
import removeMedicine from '../../../queries/remove-medicine.cypher?raw';
import medicines from '../../../queries/medicines.cypher?raw';
import doctors from '../../../queries/doctors.cypher?raw';
import neighborhood from '../../../queries/explore-neighborhood.cypher?raw';
import interactions from '../../../queries/explore-interactions.cypher?raw';

export const FINDING_QUERIES = { direct, enzyme, stacked, duplicate };
export const Q = { canHave, search, talkToWhom, addMedicine, addGeneric, removeMedicine, medicines, doctors, neighborhood, interactions };
