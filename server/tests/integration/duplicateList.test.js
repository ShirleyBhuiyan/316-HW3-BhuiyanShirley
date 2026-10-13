/**
 * duplicateList.test.js
 *
 * POST /api/lists/:id/duplicate, through real HTTP requests (supertest) to the
 * real app, backed by a real MongoDB running in memory. Nothing is mocked.
 *
 * Every test follows the same three steps:
 *
 *   1. put lists in the database          insertLists([...])
 *   2. send a request                     await api().post(`/api/lists/${id}/duplicate`)
 *   3. check the response and what the database now holds
 *
 * listsApi.test.js tests every other route the same way, and is the place to
 * look for examples.
 *
 * YOU WRITE THESE TESTS. Each it.todo below names one test. Turn each into a
 * real test by changing it.todo('...') to it('...', () => { ... }) and
 * writing the test body. Keep the names: they are how your tests are graded.
 * Your tests must pass against a correct server, and should fail against one
 * that gets the behavior in their name wrong.
 */
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { clearDatabase, insertLists, startDatabase, stopDatabase } from '../helpers/database.js';
import { CHORES_LIST, WEEKEND_LIST } from '../helpers/fixtures.js';
import { List } from '../../src/models/List.js';

const app = createApp({ logRequests: false });
const api = () => request(app);

/** an id shaped like a real one that no list has */
const MISSING_ID = new mongoose.Types.ObjectId().toString();

beforeAll(startDatabase);
afterAll(stopDatabase);
beforeEach(clearDatabase);

/** @return {Promise<string[]>} the list names in home screen order */
async function namesInOrder() {
    return (await api().get('/api/lists')).body.map((list) => list.name);
}

describe('POST /api/lists/:id/duplicate', () => {
    it('answers 201 with the metadata of the copy', async () => { 
        // 1. put lists in the database  
        let [id] = await insertLists([WEEKEND_LIST]); 

        //2. send a request                     
        let response = await api().post(`/api/lists/${id}/duplicate`); 

        //3.) check the response and what the database now holds
        expect(response.status).toBe(201);
    });
    
    it('files the copy directly beneath the original', async() => {
        let [id] =  await insertLists([WEEKEND_LIST, CHORES_LIST]); 

        //duplicate the first list because id only stores the first id returned 
        await api().post(`/api/lists/${id}/duplicate`); 

        let names = await namesInOrder(); 

        // checks if the copy is right after original by names in order 
        expect(names[0]).toBe(WEEKEND_LIST.name); 
        expect(names[1]).toBe(`${WEEKEND_LIST.name} (Copy)`); 
        expect(names[2]).toBe(CHORES_LIST.name); 
    });

    it('copies every item, each with an id of its own', async() => {
        let [id] = await insertLists([WEEKEND_LIST]); 
        let response = await api().post(`/api/lists/${id}/duplicate`); 

        // find original and copy in database 
        let originalList = await List.findById(id); 
        let copiedList = await List.findById(response.body.id); 

        // make sure that they have the same amount of items otherwise it didnt copy properly
        expect(copiedList.items.length).toBe(originalList.items.length); 

        // checks if copy has the same contents as original, but each has diff id 
        for (let i = 0; i < originalList.items.length; i++) { 
            expect(copiedList.items[i].id).not.toBe(originalList.items[i].id); 
        }
    });

    it('leaves the original list as it was', async() => {
        let [id] = await insertLists([WEEKEND_LIST]); 
        let originalList = await List.findById(id); 

        await api().post(`/api/lists/${id}/duplicate`); 
        let originalCheck = await List.findById(id); 

        expect(originalCheck.name).toBe(originalList.name); 
        expect(originalCheck.items).toEqual(originalList.items);  // equal helps check if completed value is same
        expect(originalCheck.position).toBe(originalList.position);
    });

    it('does not reuse a copy name that is taken', async() => {
        let copyName = `${WEEKEND_LIST.name} (Copy)`; 
        
        // add original list and another list with same name to database 
        let [id] = await insertLists(
            [WEEKEND_LIST,
             {name: copyName,  items: [] }   
            ]); 

        let response = await api().post(`/api/lists/${id}/duplicate`); 

        expect(response.body.name).not.toBe(copyName); 

    });
    
    it('keeps a copy of a long name within 60 characters',async () => { 
        // creates list with long name 
        let list = { 
            name: "01234567890123456789012345678901234567890123456789", 
            items: []
        }; 

        let [id] = await insertLists([list]); 
        let response = await api().post(`/api/lists/${id}/duplicate`); 

        expect(response.body.name.length).toBeLessThanOrEqual(60); 
    });

    it('answers 404 for an id no list has', async() => {
        let response = await api().post(`/api/lists/${MISSING_ID}/duplicate`); // tries to duplicate list that doesn't exist 
        expect(response.status).toBe(404)

    });

});
