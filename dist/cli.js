#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = require("path");
const fs_1 = require("fs");
const store_1 = require("./core/store");
const logic_1 = require("./core/logic");
const store = new store_1.TaskStore(process.cwd());
function usage() {
    console.log(`Brutal Task CLI
Usage:
  brutal init
  brutal add <title> [--dep <taskId>...]
  brutal next
  brutal doing <taskId>
  brutal done <taskId>
  brutal dep <taskId> [--add <taskId>] [--remove <taskId>] [--set id1,id2]
  brutal plan
  brutal parse <markdownFile>
`);
}
function expectArg(arg, message) {
    if (!arg) {
        throw new Error(message);
    }
    return arg;
}
function handleInit() {
    const result = store.init();
    if (result.created) {
        console.log("Initialized .brutal/tasks.json");
    }
    else {
        console.log("Store already initialized.");
    }
}
function handleAdd(args) {
    let title;
    const deps = [];
    for (let i = 0; i < args.length; i += 1) {
        const token = args[i];
        if (token === "--dep") {
            const value = expectArg(args[i + 1], "Missing value for --dep");
            deps.push(value);
            i += 1;
            continue;
        }
        if (!title) {
            title = token;
        }
        else {
            title = `${title} ${token}`;
        }
    }
    if (!title) {
        throw new Error("Title is required for add command.");
    }
    store.ensureReady();
    const tasks = store.list();
    const missingDeps = deps.filter((dep) => !tasks.find((task) => task.id === dep));
    if (missingDeps.length > 0) {
        throw new Error(`Unknown dependency ids: ${missingDeps.join(", ")}`);
    }
    const task = store.addTask(title, deps);
    console.log(`Added [${task.id}] ${task.title}`);
    if (task.deps.length > 0) {
        console.log(`  deps: ${task.deps.join(", ")}`);
    }
}
function handleNext() {
    store.ensureReady();
    const tasks = store.list();
    const { ready, blocked } = (0, logic_1.computeNextList)(tasks);
    if (ready.length === 0 && blocked.length === 0) {
        console.log("No TODO tasks. Nice.");
        return;
    }
    if (ready.length > 0) {
        console.log("Ready:");
        ready.forEach((task) => {
            console.log(`  [${task.id}] ${task.title}`);
        });
    }
    else {
        console.log("No ready tasks.");
    }
    if (blocked.length > 0) {
        console.log("\nBlocked:");
        blocked.forEach((task) => {
            console.log(`  [${task.id}] ${task.title} (deps: ${task.deps.join(", ")})`);
        });
    }
}
function handleStatus(id, status) {
    store.ensureReady();
    const task = store.updateStatus(id, status);
    console.log(`Updated [${task.id}] -> ${task.status}`);
}
function handleDep(args) {
    const [taskId, ...rest] = args;
    if (!taskId) {
        throw new Error("Usage: brutal dep <taskId> [--add <id>] [--remove <id>] [--set id1,id2]");
    }
    store.ensureReady();
    let add = [];
    let remove = [];
    let set;
    for (let i = 0; i < rest.length; i += 1) {
        const token = rest[i];
        if (token === "--add") {
            const value = expectArg(rest[i + 1], "Missing value for --add");
            add = add.concat(value
                .split(",")
                .map((id) => id.trim())
                .filter(Boolean));
            i += 1;
        }
        else if (token === "--remove") {
            const value = expectArg(rest[i + 1], "Missing value for --remove");
            remove = remove.concat(value
                .split(",")
                .map((id) => id.trim())
                .filter(Boolean));
            i += 1;
        }
        else if (token === "--set") {
            const value = expectArg(rest[i + 1], "Missing value for --set");
            set = value
                .split(",")
                .map((id) => id.trim())
                .filter(Boolean);
            i += 1;
        }
    }
    if (set) {
        const task = store.setDeps(taskId, set);
        console.log(`Dependencies set for [${task.id}]: ${task.deps.join(", ") || "(none)"}`);
        return;
    }
    let task;
    if (add.length > 0) {
        task = store.addDeps(taskId, add);
        console.log(`Added deps for [${task.id}]: ${add.join(", ")}`);
    }
    if (remove.length > 0) {
        task = store.removeDeps(taskId, remove);
        console.log(`Removed deps for [${taskId}]: ${remove.join(", ")}`);
    }
    if (!add.length && !remove.length && !set) {
        console.log("No changes requested.");
    }
}
function handlePlan() {
    store.ensureReady();
    const tasks = store.list();
    const sorted = (0, logic_1.topoSort)(tasks);
    console.log("Execution plan:");
    sorted.forEach((task, index) => {
        console.log(`${index + 1}. [${task.id}] ${task.title} (${task.status})`);
    });
}
function parseMarkdownTasks(pathArg) {
    const resolved = (0, path_1.join)(process.cwd(), pathArg);
    const content = (0, fs_1.readFileSync)(resolved, "utf8");
    const lines = content.split(/\r?\n/);
    const entries = [];
    const taskPattern = /^-\s*\[\s*\]\s*(.+?)(?:\s*\((?:deps:|dependencies:)\s*([^)]+)\))?\s*$/i;
    for (const line of lines) {
        const match = taskPattern.exec(line.trim());
        if (match) {
            const title = match[1].trim();
            const depsRaw = match[2]?.trim();
            const deps = depsRaw
                ? depsRaw
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean)
                : [];
            entries.push({ title, deps });
        }
    }
    if (entries.length === 0) {
        console.log("No tasks found in markdown.");
        return;
    }
    store.ensureReady();
    const tasks = store.list();
    const knownIds = new Set(tasks.map((task) => task.id));
    entries.forEach((entry) => {
        const missingDeps = entry.deps.filter((dep) => !knownIds.has(dep));
        if (missingDeps.length > 0) {
            throw new Error(`Cannot add "${entry.title}" due to missing deps: ${missingDeps.join(", ")}`);
        }
        const task = store.addTask(entry.title, entry.deps);
        console.log(`Added [${task.id}] ${task.title}`);
    });
}
function handleParse(args) {
    const file = args[0];
    if (!file) {
        throw new Error("Usage: brutal parse <markdownFile>");
    }
    parseMarkdownTasks(file);
}
function main() {
    const [, , ...argv] = process.argv;
    const command = argv[0];
    const args = argv.slice(1);
    try {
        switch (command) {
            case "init":
                handleInit();
                break;
            case "add":
                handleAdd(args);
                break;
            case "next":
                handleNext();
                break;
            case "doing":
                handleStatus(expectArg(args[0], "Missing task id for doing command"), "doing");
                break;
            case "done":
                handleStatus(expectArg(args[0], "Missing task id for done command"), "done");
                break;
            case "dep":
                handleDep(args);
                break;
            case "plan":
                handlePlan();
                break;
            case "parse":
                handleParse(args);
                break;
            case undefined:
            case "help":
            case "-h":
            case "--help":
                usage();
                break;
            default:
                console.error(`Unknown command: ${command}`);
                usage();
                process.exitCode = 1;
        }
    }
    catch (error) {
        if (error instanceof Error) {
            console.error(error.message);
        }
        else {
            console.error(error);
        }
        process.exitCode = 1;
    }
}
main();
