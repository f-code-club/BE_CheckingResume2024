import { QueryArrayConfig, QueryArrayResult } from "pg";

interface Client {
    query: (config: QueryArrayConfig) => Promise<QueryArrayResult>;
}

export const create_judgeQuery = `-- name: create_judge :exec
INSERT INTO judges (
    username,
    password,
    name
) VALUES (
    $1,
    $2,
    $3
)`;

export interface create_judgeArgs {
    username: string;
    password: string;
    name: string;
}

export async function create_judge(client: Client, args: create_judgeArgs): Promise<void> {
    await client.query({
        text: create_judgeQuery,
        values: [args.username, args.password, args.name],
        rowMode: "array"
    });
}

export const get_judgeQuery = `-- name: get_judge :one
SELECT id, username, password
FROM judges
WHERE id = $1
LIMIT 1`;

export interface get_judgeArgs {
    id: number;
}

export interface get_judgeRow {
    id: number;
    username: string;
    password: string;
}

export async function get_judge(client: Client, args: get_judgeArgs): Promise<get_judgeRow | null> {
    const result = await client.query({
        text: get_judgeQuery,
        values: [args.id],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        id: row[0],
        username: row[1],
        password: row[2]
    };
}

export const get_judge_by_usernameQuery = `-- name: get_judge_by_username :one
SELECT id, username, password
FROM judges
WHERE username = $1
LIMIT 1`;

export interface get_judge_by_usernameArgs {
    username: string;
}

export interface get_judge_by_usernameRow {
    id: number;
    username: string;
    password: string;
}

export async function get_judge_by_username(client: Client, args: get_judge_by_usernameArgs): Promise<get_judge_by_usernameRow | null> {
    const result = await client.query({
        text: get_judge_by_usernameQuery,
        values: [args.username],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        id: row[0],
        username: row[1],
        password: row[2]
    };
}

export const get_last_resume_idQuery = `-- name: get_last_resume_id :one
SELECT MAX(id) as max FROM resumes`;

export interface get_last_resume_idRow {
    max: string;
}

export async function get_last_resume_id(client: Client): Promise<get_last_resume_idRow | null> {
    const result = await client.query({
        text: get_last_resume_idQuery,
        values: [],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        max: row[0]
    };
}

export const get_new_resumesQuery = `-- name: get_new_resumes :many
SELECT id, path
FROM resumes
WHERE judge_id IS NULL`;

export interface get_new_resumesRow {
    id: number;
    path: string;
}

export async function get_new_resumes(client: Client): Promise<get_new_resumesRow[]> {
    const result = await client.query({
        text: get_new_resumesQuery,
        values: [],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            path: row[1]
        };
    });
}

export const get_resume_by_idQuery = `-- name: get_resume_by_id :one
SELECT path
FROM resumes
WHERE id = $1
LIMIT 1`;

export interface get_resume_by_idArgs {
    id: number;
}

export interface get_resume_by_idRow {
    path: string;
}

export async function get_resume_by_id(client: Client, args: get_resume_by_idArgs): Promise<get_resume_by_idRow | null> {
    const result = await client.query({
        text: get_resume_by_idQuery,
        values: [args.id],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        path: row[0]
    };
}

export const add_feedbackQuery = `-- name: add_feedback :one
UPDATE resumes
SET
    feedback = $2,
    judge_id = $3
WHERE
    id = $1 AND
    judge_id IS NULL
RETURNING id`;

export interface add_feedbackArgs {
    id: number;
    feedback: string | null;
    judgeId: number | null;
}

export interface add_feedbackRow {
    id: number;
}

export async function add_feedback(client: Client, args: add_feedbackArgs): Promise<add_feedbackRow | null> {
    const result = await client.query({
        text: add_feedbackQuery,
        values: [args.id, args.feedback, args.judgeId],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        id: row[0]
    };
}

export const get_unapproved_resumeQuery = `-- name: get_unapproved_resume :one
SELECT resumes.id, path, judges.name as judge_name, feedback
FROM resumes
INNER JOIN judges ON judges.id = resumes.judge_id
WHERE approved = false AND judge_id IS NOT NULL
LIMIT 1`;

export interface get_unapproved_resumeRow {
    id: number;
    path: string;
    judgeName: string;
    feedback: string | null;
}

export async function get_unapproved_resume(client: Client): Promise<get_unapproved_resumeRow | null> {
    const result = await client.query({
        text: get_unapproved_resumeQuery,
        values: [],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        id: row[0],
        path: row[1],
        judgeName: row[2],
        feedback: row[3]
    };
}

export const approve_resumeQuery = `-- name: approve_resume :exec
UPDATE resumes SET approved = true WHERE id = $1`;

export interface approve_resumeArgs {
    id: number;
}

export async function approve_resume(client: Client, args: approve_resumeArgs): Promise<void> {
    await client.query({
        text: approve_resumeQuery,
        values: [args.id],
        rowMode: "array"
    });
}

export const create_resumeQuery = `-- name: create_resume :exec
INSERT INTO resumes (id, author, path, created_at)
VALUES ($1, $2, $3, $4)`;

export interface create_resumeArgs {
    id: number;
    author: string;
    path: string;
    createdAt: Date;
}

export async function create_resume(client: Client, args: create_resumeArgs): Promise<void> {
    await client.query({
        text: create_resumeQuery,
        values: [args.id, args.author, args.path, args.createdAt],
        rowMode: "array"
    });
}

export const get_resumes_to_sentQuery = `-- name: get_resumes_to_sent :many
SELECT id, author, feedback 
FROM resumes 
WHERE
    feedback IS NOT NULL AND
    sent = false AND
    approved = true`;

export interface get_resumes_to_sentRow {
    id: number;
    author: string;
    feedback: string | null;
}

export async function get_resumes_to_sent(client: Client): Promise<get_resumes_to_sentRow[]> {
    const result = await client.query({
        text: get_resumes_to_sentQuery,
        values: [],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            author: row[1],
            feedback: row[2]
        };
    });
}

export const archive_resumeQuery = `-- name: archive_resume :exec
UPDATE resumes SET sent = true WHERE id = $1`;

export interface archive_resumeArgs {
    id: number;
}

export async function archive_resume(client: Client, args: archive_resumeArgs): Promise<void> {
    await client.query({
        text: archive_resumeQuery,
        values: [args.id],
        rowMode: "array"
    });
}

