import { clone, type Design } from './model';
export function history() {
    const past: Design[] = [],
        future: Design[] = [];
    return {
        push(before: Design) {
            past.push(clone(before));
            if (past.length > 60) past.shift();
            future.length = 0;
        },
        move(current: Design, redo = false) {
            const target = (redo ? future : past).pop();
            if (!target) return current;
            (redo ? past : future).push(clone(current));
            return target;
        },
    };
}
