/**
 * listController.js
 *
 * The C in MVC. Each function handles one kind of request: it reads what it
 * needs from req, asks the List model for data, and sends back a DTO.
 *
 * None of these catch errors. A failed validation or a bad id is thrown, and
 * Express 5 passes it along to errorHandler.
 */
import { List, buildUnusedName, DEFAULT_LIST_NAME, MAX_NAME_LENGTH, newItemId} from '../models/List.js'; // List.js exports all of this (already written)
import { toListJSON, toMetadata, toItemJSON, fromRequest } from '../dto/listDTO.js'; // listDTO.js exports all of this (already written)
import { HttpError } from '../middleware/errorHandlers.js';

/** GET /api/lists, the home screen: metadata only, never items */
export async function getAllMetadata(req, res) {
    // BUILDER: each call adds to the query and returns it, and nothing is sent
    // to the database until it is awaited. select() fetches just the completed
    // flags, which is all the counts need.
    const lists = await List.find()
        .sort('position')
        .select('name items.completed')
        .lean();
    res.json(lists.map(toMetadata));
}

/** GET /api/lists/:id, one whole list, for editing */
export async function getList(req, res) {
    const list = await findList(req.params.id);
    res.json(toListJSON(list));
}

/** DELETE /api/lists/:id */
export async function deleteList(req, res) {
    const deleted = await List.findByIdAndDelete(req.params.id);
    if (deleted === null) throw new HttpError(404, 'There is no list with that id.');
    res.status(204).end();
}

async function findList(id) {
    const list = await List.findById(id);
    if (list === null) throw new HttpError(404, 'There is no list with that id.');
    return list;
}

/** POST /api/lists 
 * makes a new, empty list at the bottom of the home screen, 
 * named Untitled List, or Untitled List 2, 3 and so on if that name is taken, 
 * and answers 201 with its metadata.
*/
export async function createList(req, res) {
    const lists = await List.find(); // gets existing lists so we don't rename later and can put new list in proper position 

    // array full of names of lists already being used 
    let takenNames = []; 
    for (let i = 0; i < lists.length; i++){ 
        takenNames.push(lists[i].name); 
    }
    let name = buildUnusedName(takenNames, DEFAULT_LIST_NAME); // for untitled, 1, 2, 3. ...
    let bottomOfHomeScreen = lists.length; 
    let newList = await List.create({name: name, position: bottomOfHomeScreen, items: []}); 

    res.status(201).json(toMetadata(newList));
}

/** PUT /api/lists/:id 
 * replaces the list's name and items with the ones sent, 
 * and answers with its new metadata. 
 * A body without a name string and an items array is a 400, 
 * and a PUT never moves a list, whatever it sends.
*/
export async function saveList(req, res) {
    let list = await findList(req.params.id); // find the list to be updated 

    let updatedList = fromRequest(req.body); 
    
    // checks if string name or items array is misisng because
    // fromRequest @return — { name, items }, or null if either is missing
    if (updatedList === null) { 
        throw new HttpError(400, 'A list requires a name and items.');
    }

    // replaces the list's name and items
    list.name = updatedList.name; 
    list.items = updatedList.items; 

    await list.save(); // saves changes made to mongo database 
    res.json(toMetadata(list));
}

/** POST /api/lists/:id/duplicate 
 * copies the list, items and all, directly beneath the original, 
 * named after it with (Copy) on the end, or the next name that is free and no longer than 60 characters. 
 * Every copied item gets a new id of its own. 
 * It answers 201 with the copy's metadata.
*/
export async function duplicateList(req, res) {
    let originalList = await findList(req.params.id) // find list to be duplicated 
    let copiedList; 
    let lists = await List.find(); // all lists made 
    let takenNames = []; 

    for (let i = 0; i < lists.length; i++) { 
        takenNames.push(lists[i].name); 
    }

    // make sure its within 60 character limit 
    let copyName = originalList.name.slice(0, 53); 
    copyName = copyName + " (Copy)"; 
    copyName = buildUnusedName(takenNames, copyName); 
    copyName.trimEnd(); 

    //Every copied item gets a new id of its own: 
    let copiedItems = []; 
    for (let i = 0; i < originalList.items.length; i++) { 
        let item = toItemJSON(originalList.items[i]); // new item object 
        item.id = newItemId(); 
        copiedItems.push(item); 
    }

    // shifts lists down to make space for duplicated version 
    for (let i = 0; i < lists.length; i++) { 
        let listToShift = lists[i]; //gets current list 

        if(listToShift.position > originalList.position) { // checks if this list comes after original list 
            listToShift.position++; // if it does come after original list, then shift it down one position 
            await listToShift.save();  // save updated position to database 

        }
    }

    // copy is creted and  directly beneath original 
    copiedList = await List.create({ name: copyName, position: originalList.position + 1, items: copiedItems}); 
    res.status(201).json(toMetadata(copiedList));
}