"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskStore = void 0;
exports.ensureDirForFile = ensureDirForFile;
const fs_1 = require("fs");
const path_1 = require("path");
const crc32_1 = require("./crc32");
const STORE_DIR = ".brutal";
const STORE_FILE = "tasks.json";
const STORE_VERSION = 1;
class TaskStore {
    constructor(baseDir) {
        this.baseDir = baseDir;
    }
    get storeDirPath() {
        return (0, path_1.join)(this.baseDir, STORE_DIR);
    }
    get storeFilePath() {
        return (0, path_1.join)(this.storeDirPath, STORE_FILE);
    }
    init() {
        if (!(0, fs_1.existsSync)(this.storeDirPath)) {
            (0, fs_1.mkdirSync)(this.storeDirPath, { recursive: true });
        }
        if (!(0, fs_1.existsSync)(this.storeFilePath)) {
            const data = {
                version: STORE_VERSION,
                tasks: [],
            };
            (0, fs_1.writeFileSync)(this.storeFilePath, JSON.stringify(data, null, 2), "utf8");
            return { created: true };
        }
        return { created: false };
    }
    ensureReady() {
        if (!(0, fs_1.existsSync)(this.storeFilePath)) {
            throw new Error("Store not initialized. Run `brutal init` first.");
        }
    }
    load() {
        this.ensureReady();
        const raw = (0, fs_1.readFileSync)(this.storeFilePath, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed.version !== STORE_VERSION || !Array.isArray(parsed.tasks)) {
            throw new Error("Unsupported tasks.json format.");
        }
        return parsed;
    }
    save(data) {
        if (!(0, fs_1.existsSync)(this.storeDirPath)) {
            (0, fs_1.mkdirSync)(this.storeDirPath, { recursive: true });
        }
        (0, fs_1.writeFileSync)(this.storeFilePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    }
    list() {
        const data = this.load();
        return [...data.tasks].sort((a, b) => {
            if (a.createdAt === b.createdAt) {
                return a.id.localeCompare(b.id);
            }
            return a.createdAt.localeCompare(b.createdAt);
        });
    }
    getById(id) {
        const data = this.load();
        return data.tasks.find((task) => task.id === id);
    }
    addTask(title, deps = []) {
        const trimmedTitle = title.trim();
        if (!trimmedTitle) {
            throw new Error("Title is required.");
        }
        const id = (0, crc32_1.taskIdFromTitle)(trimmedTitle);
        const now = new Date().toISOString();
        const data = this.load();
        const existing = data.tasks.find((task) => task.id === id);
        if (existing) {
            if (existing.title !== trimmedTitle) {
                throw new Error(`Hash collision for ID ${id}. Choose a different title.`);
            }
            throw new Error(`Task already exists with id ${id}.`);
        }
        const task = {
            id,
            title: trimmedTitle,
            status: "todo",
            deps: Array.from(new Set(deps.filter(Boolean))),
            createdAt: now,
            updatedAt: now,
        };
        data.tasks.push(task);
        this.save(data);
        return task;
    }
    updateStatus(id, status) {
        const data = this.load();
        const task = data.tasks.find((item) => item.id === id);
        if (!task) {
            throw new Error(`Task not found: ${id}`);
        }
        task.status = status;
        task.updatedAt = new Date().toISOString();
        this.save(data);
        return task;
    }
    setDeps(id, deps) {
        const data = this.load();
        const task = data.tasks.find((item) => item.id === id);
        if (!task) {
            throw new Error(`Task not found: ${id}`);
        }
        task.deps = Array.from(new Set(deps.filter(Boolean)));
        task.updatedAt = new Date().toISOString();
        this.save(data);
        return task;
    }
    addDeps(id, deps) {
        const data = this.load();
        const task = data.tasks.find((item) => item.id === id);
        if (!task) {
            throw new Error(`Task not found: ${id}`);
        }
        const newDeps = new Set(task.deps);
        deps.forEach((dep) => {
            if (dep && dep !== id) {
                newDeps.add(dep);
            }
        });
        task.deps = Array.from(newDeps);
        task.updatedAt = new Date().toISOString();
        this.save(data);
        return task;
    }
    removeDeps(id, deps) {
        const data = this.load();
        const task = data.tasks.find((item) => item.id === id);
        if (!task) {
            throw new Error(`Task not found: ${id}`);
        }
        const removeSet = new Set(deps);
        task.deps = task.deps.filter((dep) => !removeSet.has(dep));
        task.updatedAt = new Date().toISOString();
        this.save(data);
        return task;
    }
}
exports.TaskStore = TaskStore;
function ensureDirForFile(filePath) {
    const dir = (0, path_1.dirname)(filePath);
    if (!(0, fs_1.existsSync)(dir)) {
        (0, fs_1.mkdirSync)(dir, { recursive: true });
    }
}
