"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildTaskMap = buildTaskMap;
exports.findMissingDependencies = findMissingDependencies;
exports.computeReadyTasks = computeReadyTasks;
exports.computeNextList = computeNextList;
exports.topoSort = topoSort;
function buildTaskMap(tasks) {
    const map = new Map();
    for (const task of tasks) {
        map.set(task.id, task);
    }
    return map;
}
function findMissingDependencies(tasks) {
    const map = buildTaskMap(tasks);
    const missing = new Map();
    for (const task of tasks) {
        const unknown = task.deps.filter((dep) => !map.has(dep));
        if (unknown.length > 0) {
            missing.set(task.id, unknown);
        }
    }
    return missing;
}
function computeReadyTasks(tasks) {
    const map = buildTaskMap(tasks);
    const ready = [];
    for (const task of tasks) {
        if (task.status !== "todo") {
            continue;
        }
        const blocked = task.deps.some((dep) => {
            const dependency = map.get(dep);
            return !dependency || dependency.status !== "done";
        });
        if (!blocked) {
            ready.push(task);
        }
    }
    return ready.sort((a, b) => {
        if (a.createdAt === b.createdAt) {
            return a.id.localeCompare(b.id);
        }
        return a.createdAt.localeCompare(b.createdAt);
    });
}
function computeNextList(tasks) {
    const map = buildTaskMap(tasks);
    const ready = computeReadyTasks(tasks);
    const readyIds = new Set(ready.map((task) => task.id));
    const blocked = tasks
        .filter((task) => task.status === "todo" && !readyIds.has(task.id))
        .sort((a, b) => {
        if (a.createdAt === b.createdAt) {
            return a.id.localeCompare(b.id);
        }
        return a.createdAt.localeCompare(b.createdAt);
    })
        .filter((task) => task.deps.some((dep) => map.has(dep)));
    return { ready, blocked };
}
function topoSort(tasks) {
    const map = buildTaskMap(tasks);
    const inDegree = new Map();
    for (const task of tasks) {
        inDegree.set(task.id, 0);
    }
    for (const task of tasks) {
        for (const dep of task.deps) {
            if (!map.has(dep)) {
                throw new Error(`Task ${task.id} depends on missing task ${dep}`);
            }
            inDegree.set(task.id, (inDegree.get(task.id) ?? 0) + 1);
        }
    }
    const queue = [];
    for (const task of tasks) {
        if ((inDegree.get(task.id) ?? 0) === 0) {
            queue.push(task);
        }
    }
    queue.sort((a, b) => {
        if (a.createdAt === b.createdAt) {
            return a.id.localeCompare(b.id);
        }
        return a.createdAt.localeCompare(b.createdAt);
    });
    const result = [];
    const inDegreeCopy = new Map(inDegree);
    while (queue.length > 0) {
        const current = queue.shift();
        if (!current) {
            break;
        }
        result.push(current);
        for (const task of tasks) {
            if (task.deps.includes(current.id)) {
                const currentDegree = (inDegreeCopy.get(task.id) ?? 0) - 1;
                inDegreeCopy.set(task.id, currentDegree);
                if (currentDegree === 0) {
                    queue.push(task);
                    queue.sort((a, b) => {
                        if (a.createdAt === b.createdAt) {
                            return a.id.localeCompare(b.id);
                        }
                        return a.createdAt.localeCompare(b.createdAt);
                    });
                }
            }
        }
    }
    if (result.length !== tasks.length) {
        const cycleIds = detectCycle(tasks);
        throw new Error(`Cycle detected in tasks: ${cycleIds.join(" -> ")}`);
    }
    return result;
}
function detectCycle(tasks) {
    const map = buildTaskMap(tasks);
    const visited = new Set();
    const stack = new Set();
    const path = [];
    const dfs = (taskId) => {
        if (stack.has(taskId)) {
            const startIndex = path.indexOf(taskId);
            return path.slice(startIndex).concat(taskId);
        }
        if (visited.has(taskId)) {
            return undefined;
        }
        visited.add(taskId);
        stack.add(taskId);
        path.push(taskId);
        const task = map.get(taskId);
        if (task) {
            for (const dep of task.deps) {
                const cycle = dfs(dep);
                if (cycle) {
                    return cycle;
                }
            }
        }
        stack.delete(taskId);
        path.pop();
        return undefined;
    };
    for (const task of tasks) {
        const cycle = dfs(task.id);
        if (cycle) {
            return cycle;
        }
    }
    return [];
}
