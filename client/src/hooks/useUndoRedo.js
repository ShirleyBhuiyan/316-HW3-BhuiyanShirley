/**
 * useUndoRedo.js
 *
 * Undo and redo by keeping snapshots: the Memento pattern. Before every edit,
 * keep the old value. Undo does not reverse anything; it goes back to an
 * earlier snapshot.
 *
 *     past      [oldest, ..., newest]   what undo can go back to
 *     present   the value on screen
 *     future    [next, ..., furthest]   what redo can go forward to
 *
 * THIS IS A PLACEHOLDER, and replacing it is part of the assignment. It keeps
 * only the present value, so edits show on screen, but nothing can be undone. Keep what it returns exactly as it is: CurrentListContext and the
 * tests depend on those names.
 */
import { useState } from 'react';

/** the most snapshots the past may hold; older ones are forgotten */
export const LIMIT = 100;

export function useUndoRedo(initialValue) {
    // remembers versions of list 
    const [past, setPast] = useState([]); // old list 
    const [present, setPresent] = useState(initialValue); // current list 
    const [future, setFuture] = useState([]); // new version 

    // moves the present into the past 
    const set = (updater) => { 
        setPast([...past, present].slice(-LIMIT)); // copies old version and adds current version to end and enforces 100 snapshot limit 
        setPresent(updater(present)); // most updated snapshot is saved 
        setFuture([]); // redo is cleared when a change is made 
    }; 

    // implements undo, goes backward 
    const undo = () => { 
        if (past.length === 0) { // if there is nothing in the past, there is nothing to go back to 
            return;
        }

        setFuture([present, ...future]);  // saves current version in future 
        setPresent(past[past.length -1]); // restores the most revent previous snap
        setPast(past.slice(0, -1));  // removes restored snap from past 

    }; 
        // implements redo feature, goes forward 
        const redo = () => { 
            if (future.length === 0) { // if there is nothing in the future, there is nothing to go forward to 
                return;
            }

            setPast([...past, present].slice(-LIMIT)); // saves current in past 
            setPresent(future[0]); // restores first snap in future 
            setFuture(future.slice(1)); // and removes it from future 
        }; 

        // implements reset - starts again with no history at all
        const reset = (value) => { 
            setPast([]); 
            setPresent(value); 
            setFuture([]);
        }; 

// gives app access to the functions and current values 
    return {
        present,
        /** records a change. updater is given the present value and returns the new one */
        set,
        undo,
        redo,
        /** starts again from value, with nothing to undo or redo */
        reset,
        // conditions say whether there is a snapshot to go back or forward to 
        canUndo: past.length > 0 ,
        canRedo: future.length > 0 
    };
}