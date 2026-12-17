import apiClient from './apiClient';
import type {
  CreateMessageThreadPayload,
  MessageThreadDetailDto,
  MessageThreadSummaryDto,
} from '../types/enterprise';
import type { UserSummary } from '../types/user';

export const messagingService = {
  async getDoctors(): Promise<UserSummary[]> {
    const { data } = await apiClient.get<UserSummary[]>('/messages/doctors');
    return data;
  },

  async getThreads(): Promise<MessageThreadSummaryDto[]> {
    const { data } = await apiClient.get<MessageThreadSummaryDto[]>('/messages/threads');
    return data;
  },

  async createThread(payload: CreateMessageThreadPayload): Promise<MessageThreadDetailDto> {
    const { data } = await apiClient.post<MessageThreadDetailDto>('/messages/threads', payload);
    return data;
  },

  async getThreadDetail(threadId: number): Promise<MessageThreadDetailDto> {
    const { data } = await apiClient.get<MessageThreadDetailDto>(`/messages/threads/${threadId}`);
    return data;
  },

  async reply(threadId: number, body: string): Promise<MessageThreadDetailDto> {
    const { data } = await apiClient.post<MessageThreadDetailDto>(
      `/messages/threads/${threadId}/reply`,
      { body }
    );
    return data;
  },

  async closeThread(threadId: number): Promise<MessageThreadSummaryDto> {
    const { data } = await apiClient.post<MessageThreadSummaryDto>(
      `/messages/threads/${threadId}/close`
    );
    return data;
  },
};
