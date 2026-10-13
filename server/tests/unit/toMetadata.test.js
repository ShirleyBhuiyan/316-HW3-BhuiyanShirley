/**
 * toMetadata.test.js
 *
 * toMetadata turns one list from the database into the four fields the home
 * screen draws a card from. It is a pure function, so a test is three steps:
 * make a list, call toMetadata, check what came back. No database is needed,
 * because new List(...) builds a document in memory without saving it.
 *
 * YOU WRITE THESE TESTS. Each it.todo below names one test. Turn each into a
 * real test by changing it.todo('...') to it('...', () => { ... }) and
 * writing the test body. Keep the names: they are how your tests are graded.
 * Your tests must pass against a correct server, and should fail against one
 * that gets the behavior in their name wrong.
 */
import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { toMetadata } from '../../src/dto/listDTO.js';
import { List } from '../../src/models/List.js';
import { EMPTY_LIST, WEEKEND_LIST } from '../helpers/fixtures.js';

/** @return {List} an unsaved list document, as a query would hand it back */
const document = (values) => new List({ position: 0, ...values });

describe('toMetadata', () => {
    it('has exactly the fields id, name, itemCount and completedCount', () => { 
        let list = document(WEEKEND_LIST); // 1.) make a list

        /* toMetadata turns one list from the database into the four fields the home
        screen draws a card from */ 
        let result = toMetadata(list);  // 2.) call toMetadata

        // 3.) check what came back
        expect(Object.keys(result).sort()).toEqual(['id', 'name', "itemCount", "completedCount"]);
    });

    it.to('sends the id as a string, not an ObjectId', () => { 
        let list = document(WEEKEND_LIST); // 1.) make a list
        let metaData = toMetadata(list);  // 2.) call toMetadata

        // 3.) check what came back - id needs to be string type and not ObjectID type 
        expect(typeof metaData.id).toBe('string');
    });

    it.to('sends the name unchanged', () => { 
        let list = document(WEEKEND_LIST); // 1.) make a list
        let metaData = toMetadata(list);  // 2.) call toMetadata

        // 3.) checks if name is the same 
        expect(metaData.name).toBe(list.name); 

    });

    it.todo('counts every item', () => { 
        let list = document(WEEKEND_LIST); // 1.) make a list
        let metaData = toMetadata(list);  // 2.) call toMetadata

        expect(metaData.itemCount).toBe(WEEKEND_LIST.items.length); 

    });

    it.todo('counts only the completed items', () => { 
        let list = document(WEEKEND_LIST); // 1.) make a list
        let metaData = toMetadata(list);  // 2.) call toMetadata

        expect(metaData.completedCount).toBe(WEEKEND_LIST.items.filter( (item) => item.completed).length); 
    });

    it.to('answers 0 and 0 for a list with no items', () => { 
        let list = document(EMPTY_LIST); // 1.) make a list
        let metaData = toMetadata(list);  // 2.) call toMetadata

        expect(metaData.itemCount).toBe(EMPTY_LIST.items.length); 
    });

    it.todo('works on a plain object from a lean query too', () => { 
        // create plain object 
        let plainList = { 
            _id: new mongoose.Types.ObjectId(), // 
            name: WEEKEND_LIST.name, 
            items: WEEKEND_LIST.items
        }

        let metaData = toMetadata(plainList); 

        expect(metaData).toEqual({
           id: plainList._id, 
           name: WEEKEND_LIST.name, 
           itemCount: WEEKEND_LIST.items.length,
           completedCount: WEEKEND_LIST.items.filter( (item) => item.completed).length 
        });
    });
 
});
