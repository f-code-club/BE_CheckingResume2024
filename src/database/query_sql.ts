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

export const get_all_judgesQuery = `-- name: get_all_judges :many
SELECT id, name FROM judges`;

export interface get_all_judgesRow {
    id: number;
    name: string;
}

export async function get_all_judges(client: Client): Promise<get_all_judgesRow[]> {
    const result = await client.query({
        text: get_all_judgesQuery,
        values: [],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            name: row[1]
        };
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

export const create_candidateQuery = `-- name: create_candidate :exec
INSERT INTO candidates(email) VALUES ($1)`;

export interface create_candidateArgs {
    email: string;
}

export async function create_candidate(client: Client, args: create_candidateArgs): Promise<void> {
    await client.query({
        text: create_candidateQuery,
        values: [args.email],
        rowMode: "array"
    });
}

export const get_candidateQuery = `-- name: get_candidate :one
SELECT id, email, judge_id
FROM candidates
WHERE email = $1`;

export interface get_candidateArgs {
    email: string;
}

export interface get_candidateRow {
    id: number;
    email: string;
    judgeId: number | null;
}

export async function get_candidate(client: Client, args: get_candidateArgs): Promise<get_candidateRow | null> {
    const result = await client.query({
        text: get_candidateQuery,
        values: [args.email],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        id: row[0],
        email: row[1],
        judgeId: row[2]
    };
}

export const get_last_resume_idQuery = `-- name: get_last_resume_id :one
SELECT MAX(id) FROM resumes`;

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

export const create_resumeQuery = `-- name: create_resume :exec
INSERT INTO resumes(
    id,
    gmail_id,
    candidate_id,
    subject,
    content,
    pdf_path,
    created_at
) VALUES (
    $1,
    $2,
    $3,
    $4,
    $5,
    $6,
    $7
)`;

export interface create_resumeArgs {
    id: number;
    gmailId: string;
    candidateId: number;
    subject: string;
    content: string;
    pdfPath: string;
    createdAt: Date;
}

export async function create_resume(client: Client, args: create_resumeArgs): Promise<void> {
    await client.query({
        text: create_resumeQuery,
        values: [args.id, args.gmailId, args.candidateId, args.subject, args.content, args.pdfPath, args.createdAt],
        rowMode: "array"
    });
}

export const count_resumesQuery = `-- name: count_resumes :one
SELECT COUNT(resumes.id)
FROM resumes
INNER JOIN candidates ON candidates.id = resumes.candidate_id
WHERE candidates.email = $1`;

export interface count_resumesArgs {
    email: string;
}

export interface count_resumesRow {
    count: string;
}

export async function count_resumes(client: Client, args: count_resumesArgs): Promise<count_resumesRow | null> {
    const result = await client.query({
        text: count_resumesQuery,
        values: [args.email],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        count: row[0]
    };
}

export const get_resume_pdf_pathQuery = `-- name: get_resume_pdf_path :one
SELECT pdf_path FROM resumes WHERE id = $1`;

export interface get_resume_pdf_pathArgs {
    id: number;
}

export interface get_resume_pdf_pathRow {
    pdfPath: string;
}

export async function get_resume_pdf_path(client: Client, args: get_resume_pdf_pathArgs): Promise<get_resume_pdf_pathRow | null> {
    const result = await client.query({
        text: get_resume_pdf_pathQuery,
        values: [args.id],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        pdfPath: row[0]
    };
}

export const get_resume_historiesQuery = `-- name: get_resume_histories :many
SELECT id, subject, content, pdf_path, state
FROM resumes
WHERE 
    candidate_id = (SELECT candidate_id FROM resumes WHERE resumes.id = $1) AND
    state IN ('approved', 'archived' )
ORDER BY created_at DESC`;

export interface get_resume_historiesArgs {
    id: number;
}

export interface get_resume_historiesRow {
    id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
}

export async function get_resume_histories(client: Client, args: get_resume_historiesArgs): Promise<get_resume_historiesRow[]> {
    const result = await client.query({
        text: get_resume_historiesQuery,
        values: [args.id],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            subject: row[1],
            content: row[2],
            pdfPath: row[3],
            state: row[4]
        };
    });
}

export const get_resumesQuery = `-- name: get_resumes :many
SELECT resumes.id, subject, content, pdf_path, state, created_at
FROM resumes
INNER JOIN candidates ON candidates.id = resumes.candidate_id
WHERE 
    judge_id = $1 AND
    state IN ('pending', 'finished')
ORDER BY state, created_at DESC`;

export interface get_resumesArgs {
    judgeId: number | null;
}

export interface get_resumesRow {
    id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
    createdAt: Date;
}

export async function get_resumes(client: Client, args: get_resumesArgs): Promise<get_resumesRow[]> {
    const result = await client.query({
        text: get_resumesQuery,
        values: [args.judgeId],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            subject: row[1],
            content: row[2],
            pdfPath: row[3],
            state: row[4],
            createdAt: row[5]
        };
    });
}

export const feedback_resumeQuery = `-- name: feedback_resume :exec
UPDATE resumes
SET
    score = $2,
    feedback = $3,
    state = 'finished'
WHERE 
    id = $1 AND
    state IN ('pending', 'finished')`;

export interface feedback_resumeArgs {
    id: number;
    score: number | null;
    feedback: string | null;
}

export async function feedback_resume(client: Client, args: feedback_resumeArgs): Promise<void> {
    await client.query({
        text: feedback_resumeQuery,
        values: [args.id, args.score, args.feedback],
        rowMode: "array"
    });
}

export const get_all_resumesQuery = `-- name: get_all_resumes :many
    
SELECT 
    resumes.id,
    resumes.subject,
    resumes.content,
    resumes.pdf_path,
    resumes.state,
    candidates.email AS candidate_email,
    judges.name AS judge_name,
    resumes.created_at  
FROM resumes
INNER JOIN candidates ON candidates.id = resumes.candidate_id
LEFT JOIN judges ON judges.id = candidates.judge_id`;

export interface get_all_resumesRow {
    id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
    candidateEmail: string;
    judgeName: string | null;
    createdAt: Date;
}

export async function get_all_resumes(client: Client): Promise<get_all_resumesRow[]> {
    const result = await client.query({
        text: get_all_resumesQuery,
        values: [],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            subject: row[1],
            content: row[2],
            pdfPath: row[3],
            state: row[4],
            candidateEmail: row[5],
            judgeName: row[6],
            createdAt: row[7]
        };
    });
}

export const assign_resumesQuery = `-- name: assign_resumes :exec
UPDATE candidates
SET judge_id = $2
WHERE candidates.id = (SELECT candidate_id FROM resumes WHERE resumes.id = $1)`;

export interface assign_resumesArgs {
    id: number;
    judgeId: number | null;
}

export async function assign_resumes(client: Client, args: assign_resumesArgs): Promise<void> {
    await client.query({
        text: assign_resumesQuery,
        values: [args.id, args.judgeId],
        rowMode: "array"
    });
}

export const change_assigned_resumes_stateQuery = `-- name: change_assigned_resumes_state :exec
UPDATE resumes
SET state = 'pending'
WHERE candidate_id = (SELECT candidate_id FROM resumes WHERE resumes.id = $1)`;

export interface change_assigned_resumes_stateArgs {
    id: number;
}

export async function change_assigned_resumes_state(client: Client, args: change_assigned_resumes_stateArgs): Promise<void> {
    await client.query({
        text: change_assigned_resumes_stateQuery,
        values: [args.id],
        rowMode: "array"
    });
}

export const get_judge_overviewQuery = `-- name: get_judge_overview :many
SELECT 
    resumes.id,
    resumes.state,
    candidates.email,
    resumes.content,
    resumes.created_at,
    resumes.feedback,
    resumes.score
FROM resumes
INNER JOIN candidates ON candidates.id = resumes.candidate_id
INNER JOIN judges ON judges.id = candidates.judge_id
WHERE judges.id = $1`;

export interface get_judge_overviewArgs {
    id: number;
}

export interface get_judge_overviewRow {
    id: number;
    state: string;
    email: string;
    content: string;
    createdAt: Date;
    feedback: string | null;
    score: number | null;
}

export async function get_judge_overview(client: Client, args: get_judge_overviewArgs): Promise<get_judge_overviewRow[]> {
    const result = await client.query({
        text: get_judge_overviewQuery,
        values: [args.id],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            state: row[1],
            email: row[2],
            content: row[3],
            createdAt: row[4],
            feedback: row[5],
            score: row[6]
        };
    });
}

export const approve_feedbackQuery = `-- name: approve_feedback :exec
UPDATE resumes
SET state = 'approved'
WHERE resumes.id = $1`;

export interface approve_feedbackArgs {
    id: number;
}

export async function approve_feedback(client: Client, args: approve_feedbackArgs): Promise<void> {
    await client.query({
        text: approve_feedbackQuery,
        values: [args.id],
        rowMode: "array"
    });
}

export const reject_feedbackQuery = `-- name: reject_feedback :exec
UPDATE resumes
SET 
    state = 'pending',
    feedback = NULL,
    score = NULL
WHERE resumes.id = $1`;

export interface reject_feedbackArgs {
    id: number;
}

export async function reject_feedback(client: Client, args: reject_feedbackArgs): Promise<void> {
    await client.query({
        text: reject_feedbackQuery,
        values: [args.id],
        rowMode: "array"
    });
}

export const get_approved_feedbacksQuery = `-- name: get_approved_feedbacks :many
SELECT 
    resumes.id,
    gmail_id,
    subject,
    score,
    feedback,
    candidates.email
FROM resumes
INNER JOIN candidates on candidates.id = candidate_id
WHERE state = 'approved'`;

export interface get_approved_feedbacksRow {
    id: number;
    gmailId: string;
    subject: string;
    score: number | null;
    feedback: string | null;
    email: string;
}

export async function get_approved_feedbacks(client: Client): Promise<get_approved_feedbacksRow[]> {
    const result = await client.query({
        text: get_approved_feedbacksQuery,
        values: [],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            gmailId: row[1],
            subject: row[2],
            score: row[3],
            feedback: row[4],
            email: row[5]
        };
    });
}

export const archive_resumeQuery = `-- name: archive_resume :exec
UPDATE resumes
SET state = 'archived'
WHERE id = $1`;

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

