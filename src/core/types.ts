export type TaskStatus = "todo" | "doing" | "done";

export interface Task {
	id: string;
	title: string;
	status: TaskStatus;
	deps: string[];
	createdAt: string;
	updatedAt: string;
}

export interface TaskStoreData {
	version: number;
	tasks: Task[];
}

export interface TaskGraph {
	[taskId: string]: Task;
}
