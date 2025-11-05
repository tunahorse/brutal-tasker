import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { taskIdFromTitle } from "./crc32";
import type { Task, TaskStatus, TaskStoreData } from "./types";

const STORE_DIR = ".brutal";
const STORE_FILE = "tasks.json";
const STORE_VERSION = 1;

export class TaskStore {
	private readonly baseDir: string;

	constructor(baseDir: string) {
		this.baseDir = baseDir;
	}

	private get storeDirPath(): string {
		return join(this.baseDir, STORE_DIR);
	}

	private get storeFilePath(): string {
		return join(this.storeDirPath, STORE_FILE);
	}

	init(): { created: boolean } {
		if (!existsSync(this.storeDirPath)) {
			mkdirSync(this.storeDirPath, { recursive: true });
		}
		if (!existsSync(this.storeFilePath)) {
			const data: TaskStoreData = {
				version: STORE_VERSION,
				tasks: [],
			};
			writeFileSync(this.storeFilePath, JSON.stringify(data, null, 2), "utf8");
			return { created: true };
		}
		return { created: false };
	}

	ensureReady(): void {
		if (!existsSync(this.storeFilePath)) {
			throw new Error("Store not initialized. Run `brutal init` first.");
		}
	}

	load(): TaskStoreData {
		this.ensureReady();
		const raw = readFileSync(this.storeFilePath, "utf8");
		const parsed = JSON.parse(raw) as TaskStoreData;
		if (parsed.version !== STORE_VERSION || !Array.isArray(parsed.tasks)) {
			throw new Error("Unsupported tasks.json format.");
		}
		return parsed;
	}

	save(data: TaskStoreData): void {
		if (!existsSync(this.storeDirPath)) {
			mkdirSync(this.storeDirPath, { recursive: true });
		}
		writeFileSync(
			this.storeFilePath,
			`${JSON.stringify(data, null, 2)}\n`,
			"utf8",
		);
	}

	list(): Task[] {
		const data = this.load();
		return [...data.tasks].sort((a, b) => {
			if (a.createdAt === b.createdAt) {
				return a.id.localeCompare(b.id);
			}
			return a.createdAt.localeCompare(b.createdAt);
		});
	}

	getById(id: string): Task | undefined {
		const data = this.load();
		return data.tasks.find((task) => task.id === id);
	}

	addTask(title: string, deps: string[] = []): Task {
		const trimmedTitle = title.trim();
		if (!trimmedTitle) {
			throw new Error("Title is required.");
		}
		const id = taskIdFromTitle(trimmedTitle);
		const now = new Date().toISOString();
		const data = this.load();
		const existing = data.tasks.find((task) => task.id === id);
		if (existing) {
			if (existing.title !== trimmedTitle) {
				throw new Error(
					`Hash collision for ID ${id}. Choose a different title.`,
				);
			}
			throw new Error(`Task already exists with id ${id}.`);
		}
		const task: Task = {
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

	updateStatus(id: string, status: TaskStatus): Task {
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

	setDeps(id: string, deps: string[]): Task {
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

	addDeps(id: string, deps: string[]): Task {
		const data = this.load();
		const task = data.tasks.find((item) => item.id === id);
		if (!task) {
			throw new Error(`Task not found: ${id}`);
		}
		const newDeps = new Set(task.deps);
		for (const dep of deps) {
			if (dep && dep !== id) {
				newDeps.add(dep);
			}
		}
		task.deps = Array.from(newDeps);
		task.updatedAt = new Date().toISOString();
		this.save(data);
		return task;
	}

	removeDeps(id: string, deps: string[]): Task {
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

export function ensureDirForFile(filePath: string): void {
	const dir = dirname(filePath);
	if (!existsSync(dir)) {
		mkdirSync(dir, { recursive: true });
	}
}
