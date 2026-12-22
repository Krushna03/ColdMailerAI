import { Response } from "express";

const workspaceSubscribers = new Map<string, Set<Response>>();

export function subscribeInboundEvents(workspaceId: string, res: Response): () => void {
  const key = String(workspaceId);
  let clients = workspaceSubscribers.get(key);
  if (!clients) {
    clients = new Set<Response>();
    workspaceSubscribers.set(key, clients);
  }
  clients.add(res);

  return () => {
    const current = workspaceSubscribers.get(key);
    if (!current) return;
    current.delete(res);
    if (current.size === 0) {
      workspaceSubscribers.delete(key);
    }
  };
}

export function emitInboundReplyEvent(
  workspaceId: string,
  payload: { newRepliesCount: number; mailboxId?: string; source?: string }
): void {
  const key = String(workspaceId);
  const clients = workspaceSubscribers.get(key);
  if (!clients || clients.size === 0) return;

  const data = JSON.stringify({
    ...payload,
    timestamp: new Date().toISOString(),
  });

  for (const res of clients) {
    try {
      res.write(`event: new_reply\ndata: ${data}\n\n`);
    } catch {
      clients.delete(res);
    }
  }
}
