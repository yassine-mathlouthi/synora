'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { researchApi } from './api';
import type { AgentEvent } from './types';

export interface AgentEntry {
  id: string;
  event: AgentEvent;
}
type Connection =
  'connecting' | 'live' | 'reconnecting' | 'finished' | 'offline';

export function useAgentEvents(id: string) {
  const client = useQueryClient();
  const [entries, setEntries] = useState<AgentEntry[]>([]);
  const [connection, setConnection] = useState<Connection>('connecting');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const stream = new EventSource(researchApi.eventUrl(id));
    const seen = new Set<string>();
    stream.onopen = () => setConnection('live');
    stream.onerror = () =>
      setConnection(
        stream.readyState === EventSource.CLOSED ? 'offline' : 'reconnecting',
      );
    stream.addEventListener('agent', (message: MessageEvent<string>) => {
      if (seen.has(message.lastEventId)) return;
      seen.add(message.lastEventId);
      const event = JSON.parse(message.data) as AgentEvent;
      setEntries((current) => [...current, { id: message.lastEventId, event }]);
    });
    stream.addEventListener('finished', () => {
      stream.close();
      setConnection('finished');
      void client.invalidateQueries({ queryKey: ['run', id] });
      void client.invalidateQueries({ queryKey: ['research'] });
      void client.invalidateQueries({ queryKey: ['openai-usage'] });
    });
    return () => stream.close();
  }, [client, id, attempt]);
  function reconnect() {
    setConnection('connecting');
    setEntries([]);
    retry((n) => n + 1);
  }
  return { entries, connection, reconnect };
}
