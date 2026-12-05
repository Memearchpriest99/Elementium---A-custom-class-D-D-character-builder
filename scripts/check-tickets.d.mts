export function isResolved(text: string): boolean
export function ticketProblems(text: string): { line: number; text: string }[]
export function checkTickets(root?: string): { file: string; line: number; text: string }[]
